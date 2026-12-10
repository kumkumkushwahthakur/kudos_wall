
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Body
from sqlalchemy import func, or_
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.models.kudos import Kudos
from app.models.report import Report
from app.schemas.kudos import KudosCreateSchema
from app.services.kudos_service import create_kudos, get_week_details

router = APIRouter(prefix="/api/kudos", tags=["Kudos"])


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
        Kudos.created_at.desc()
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
        Kudos.created_at.desc()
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
