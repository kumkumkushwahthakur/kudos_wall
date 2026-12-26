from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Body
from pydantic import BaseModel, Field
from sqlalchemy import func, or_
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.models.kudos import Kudos
from app.models.tag import Tag
from app.models.report import Report
from app.models.notification import Notification
from app.schemas.kudos import KudosCreateSchema
from app.services.kudos_service import create_kudos, get_week_details

router = APIRouter(prefix="/api/kudos", tags=["Kudos"])


class KudosEditSchema(BaseModel):
    message: str = Field(min_length=10, max_length=280)
    tag_ids: list[int] = Field(default_factory=list)


def notify_kudos_parties(db, kudos, message, notification_type):
    for user_id in {kudos.giver_id, kudos.receiver_id}:
        db.add(
            Notification(
                user_id=user_id,
                kudos_id=kudos.id,
                notification_type=notification_type,
                message=message[:280]
            )
        )


def notify_moderators(db, kudos, message, notification_type):
    giver = db.query(User).filter(
        User.id == kudos.giver_id
    ).first()

    receiver = db.query(User).filter(
        User.id == kudos.receiver_id
    ).first()

    campuses = {
        campus
        for campus in (
            giver.campus if giver else None,
            receiver.campus if receiver else None
        )
        if campus
    }

    moderators = db.query(User).filter(
        User.is_active == True,
        User.role.in_(["campus_admin", "org_admin"])
    ).all()

    for moderator in moderators:
        if moderator.role == "org_admin" or moderator.campus in campuses:
            db.add(
                Notification(
                    user_id=moderator.id,
                    kudos_id=kudos.id,
                    notification_type=notification_type,
                    message=message[:280]
                )
            )


@router.post("/", status_code=201)
def give_kudos(
    data: KudosCreateSchema,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    kudos = create_kudos(
        db=db,
        giver=current_user,
        receiver_id=data.receiver_id,
        message=data.message,
        tag_ids=data.tag_ids
    )

    return {
        "message": "Kudos given successfully",
        "kudos_id": kudos.id
    }


# ==========================================
# SENDER: KUDOS WAITING FOR EDIT
# ==========================================

@router.get("/my-edit-required")
def get_my_edit_required_kudos(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    now = datetime.now(timezone.utc)

    kudos_items = db.query(Kudos).options(
        joinedload(Kudos.receiver),
        joinedload(Kudos.tags)
    ).filter(
        Kudos.giver_id == current_user.id,
        Kudos.moderation_status == "edit_required",
        Kudos.is_hidden == True,
        Kudos.withdrawn_at.is_(None),
        Kudos.edit_deadline.isnot(None),
        Kudos.edit_deadline > now
    ).order_by(
        Kudos.hidden_at.desc(),
        Kudos.id.desc()
    ).all()

    active_tags = db.query(Tag).filter(
        Tag.is_active == True
    ).order_by(Tag.name.asc()).all()

    result = []

    for item in kudos_items:

        latest_report = db.query(Report).filter(
            Report.kudos_id == item.id
        ).order_by(
            Report.id.desc()
        ).first()

        deadline = item.edit_deadline

        if deadline and deadline.tzinfo is None:
            deadline = deadline.replace(tzinfo=timezone.utc)

        result.append({
            "id": item.id,
            "receiver_name": item.receiver.name if item.receiver else "Unknown",
            "message": item.message,
            "tags": [
                {"id": tag.id, "name": tag.name}
                for tag in item.tags
            ],
            "edit_deadline": deadline.isoformat() if deadline else None,
            "admin_remark": (
                latest_report.resolution
                if latest_report and latest_report.resolution
                else "Please edit this Kudos as requested by the administrator."
            )
        })

    return {
        "kudos": result,
        "available_tags": [
            {"id": tag.id, "name": tag.name}
            for tag in active_tags
        ]
    }


# ==========================================
# SENDER: EDIT HIDDEN KUDOS
# ==========================================

@router.patch("/{kudos_id}/edit")
def edit_hidden_kudos(
    kudos_id: int,
    data: KudosEditSchema,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    kudos = db.query(Kudos).filter(
        Kudos.id == kudos_id,
        Kudos.giver_id == current_user.id,
        Kudos.withdrawn_at.is_(None)
    ).first()

    if not kudos:
        raise HTTPException(404, "Kudos not found")

    if kudos.moderation_status != "edit_required" or not kudos.is_hidden:
        raise HTTPException(
            409,
            "This Kudos is not waiting for an edit"
        )

    now = datetime.now(timezone.utc)
    deadline = kudos.edit_deadline

    if deadline is None:
        raise HTTPException(
            409,
            "Editing deadline is not available"
        )

    if deadline.tzinfo is None:
        deadline = deadline.replace(tzinfo=timezone.utc)

    if now > deadline:
        raise HTTPException(
            410,
            "The 24-hour editing deadline has expired"
        )

    selected_tag_ids = set(data.tag_ids)

    tags = []

    if selected_tag_ids:
        tags = db.query(Tag).filter(
            Tag.id.in_(selected_tag_ids),
            Tag.is_active == True
        ).all()

        if len(tags) != len(selected_tag_ids):
            raise HTTPException(
                400,
                "One or more selected tags are invalid"
            )

    kudos.message = data.message.strip()
    kudos.tags = tags
    kudos.edited_at = now
    kudos.moderation_status = "pending_review"
    kudos.edit_deadline = None
    kudos.is_hidden = True

    party_message = (
        "Your Kudos has been edited and submitted for admin review. "
        "It will remain hidden until an admin approves it."
    )

    admin_message = (
        f"{current_user.name} has edited a hidden Kudos. "
        "It is waiting for your review and approval."
    )

    notify_kudos_parties(
        db,
        kudos,
        party_message,
        "kudos_pending_review"
    )

    notify_moderators(
        db,
        kudos,
        admin_message,
        "kudos_pending_review"
    )

    try:
        db.commit()
        db.refresh(kudos)
    except Exception:
        db.rollback()
        raise HTTPException(
            500,
            "Unable to submit edited Kudos"
        )

    return {
        "message": "Edited Kudos submitted for admin review",
        "kudos_id": kudos.id,
        "moderation_status": kudos.moderation_status
    }


# ==========================================
# HOME DASHBOARD
# ==========================================

@router.get("/home")
def get_home_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    _, _, week_key = get_week_details()

    received = db.query(Kudos).filter(
        Kudos.receiver_id == current_user.id,
        Kudos.is_hidden == False,
        Kudos.withdrawn_at.is_(None)
    ).count()

    given = db.query(Kudos).filter(
        Kudos.giver_id == current_user.id,
        Kudos.is_hidden == False,
        Kudos.withdrawn_at.is_(None)
    ).count()

    weekly_used = db.query(Kudos).filter(
        Kudos.giver_id == current_user.id,
        Kudos.week_key == week_key,
        Kudos.withdrawn_at.is_(None)
    ).count()

    weekly_remaining = max(0, 5 - weekly_used)

    recent_items = db.query(Kudos).options(
        joinedload(Kudos.giver),
        joinedload(Kudos.receiver),
        joinedload(Kudos.tags)
    ).filter(
        Kudos.is_hidden == False,
        Kudos.withdrawn_at.is_(None),
        or_(
            Kudos.giver_id == current_user.id,
            Kudos.receiver_id == current_user.id
        )
    ).order_by(
        Kudos.created_at.desc(),
        Kudos.id.desc()
    ).limit(10).all()

    recent_kudos = [
        {
            "id": item.id,
            "giver_id": item.giver_id,
            "giver_name": item.giver.name,
            "receiver_id": item.receiver_id,
            "receiver_name": item.receiver.name,
            "message": item.message,
            "tags": [tag.name for tag in item.tags],
            "created_at": item.created_at.isoformat()
        }
        for item in recent_items
    ]

    top_members = db.query(
        User.id,
        User.name,
        User.campus,
        func.count(Kudos.id).label("kudos_count")
    ).join(
        Kudos,
        Kudos.receiver_id == User.id
    ).filter(
        Kudos.week_key == week_key,
        Kudos.is_hidden == False,
        Kudos.withdrawn_at.is_(None),
        User.is_active == True
    ).group_by(
        User.id,
        User.name,
        User.campus
    ).order_by(
        func.count(Kudos.id).desc(),
        User.name.asc()
    ).limit(5).all()

    leaderboard = [
        {
            "id": member.id,
            "name": member.name,
            "campus": member.campus,
            "kudos_count": member.kudos_count
        }
        for member in top_members
    ]

    return {
        "stats": {
            "received": received,
            "given": given,
            "weekly_used": weekly_used,
            "weekly_remaining": weekly_remaining
        },
        "recent_kudos": recent_kudos,
        "top_members": leaderboard
    }


# ==========================================
# PUBLIC KUDOS WALL
# ==========================================

@router.get("/")
def get_kudos_wall(
    campus: str = None,
    tag_id: int = None,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Kudos).options(
        joinedload(Kudos.giver),
        joinedload(Kudos.receiver),
        joinedload(Kudos.tags)
    ).filter(
        Kudos.is_hidden == False,
        Kudos.withdrawn_at.is_(None)
    )

    if campus:
        user_ids = db.query(User.id).filter(
            User.campus == campus
        ).subquery()

        query = query.filter(
            (Kudos.giver_id.in_(user_ids)) |
            (Kudos.receiver_id.in_(user_ids))
        )

    if tag_id:
        query = query.filter(
            Kudos.tags.any(id=tag_id)
        )

    total = query.count()

    items = query.order_by(
        Kudos.created_at.desc(),
        Kudos.id.desc()
    ).offset((page - 1) * limit).limit(limit).all()

    return {
        "page": page,
        "limit": limit,
        "total": total,
        "kudos": [
            {
                "id": item.id,
                "giver_id": item.giver_id,
                "giver_name": item.giver.name,
                "giver_campus": item.giver.campus,
                "receiver_id": item.receiver_id,
                "receiver_name": item.receiver.name,
                "receiver_campus": item.receiver.campus,
                "message": item.message,
                "tags": [
                    {"id": tag.id, "name": tag.name}
                    for tag in item.tags
                ],
                "created_at": item.created_at
            }
            for item in items
        ]
    }


# ==========================================
# WITHDRAW KUDOS
# ==========================================

@router.delete("/{kudos_id}")
def withdraw_kudos(
    kudos_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    kudos = db.query(Kudos).filter(
        Kudos.id == kudos_id,
        Kudos.giver_id == current_user.id,
        Kudos.withdrawn_at.is_(None)
    ).first()

    if not kudos:
        raise HTTPException(404, "Kudos not found")

    created_at = kudos.created_at

    if created_at.tzinfo is None:
        created_at = created_at.replace(tzinfo=timezone.utc)

    now = datetime.now(timezone.utc)

    if now - created_at > timedelta(minutes=10):
        raise HTTPException(
            409,
            "Kudos can only be withdrawn within 10 minutes"
        )

    if kudos.is_hidden:
        raise HTTPException(
            409,
            "Hidden Kudos cannot be withdrawn using this action"
        )

    kudos.withdrawn_at = now
    db.commit()

    return {"message": "Kudos withdrawn successfully"}


@router.post("/{kudos_id}/report", status_code=201)
def report_kudos(
    kudos_id: int,
    reason: str = Body(..., embed=True),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    kudos = db.query(Kudos).filter(
        Kudos.id == kudos_id
    ).first()

    if not kudos:
        raise HTTPException(404, "Kudos not found")

    reason = reason.strip()

    if not reason:
        raise HTTPException(400, "Report reason is required")

    existing_report = db.query(Report).filter(
        Report.kudos_id == kudos_id,
        Report.reporter_id == current_user.id
    ).first()

    if existing_report:
        raise HTTPException(
            409,
            "You have already reported this Kudos"
        )

    report = Report(
        kudos_id=kudos_id,
        reporter_id=current_user.id,
        reason=reason
    )

    try:
        db.add(report)
        db.commit()
        db.refresh(report)
    except Exception:
        db.rollback()
        raise HTTPException(500, "Unable to submit report")

    return {
        "message": "Report submitted successfully",
        "report_id": report.id
    }
