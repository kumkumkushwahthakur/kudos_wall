
from datetime import datetime, timedelta, timezone
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session, aliased

from app.database import get_db
from app.dependencies import require_roles
from app.models.user import User
from app.models.kudos import Kudos
from app.models.report import Report
from app.models.notification import Notification


router = APIRouter(prefix="/api/admin", tags=["Admin Moderation"])


class ResolveReportSchema(BaseModel):
    action: Literal["dismiss", "hide", "restore", "delete"]
    resolution: str | None = Field(default=None, max_length=500)


def get_scoped_kudos(db, kudos_id, current_user):
    giver = aliased(User)
    receiver = aliased(User)

    query = (
        db.query(Kudos)
        .join(giver, Kudos.giver_id == giver.id)
        .join(receiver, Kudos.receiver_id == receiver.id)
        .filter(Kudos.id == kudos_id)
    )

    if current_user.role == "campus_admin":
        query = query.filter(
            (giver.campus == current_user.campus) |
            (receiver.campus == current_user.campus)
        )

    kudos = query.first()

    if not kudos:
        raise HTTPException(
            status_code=404,
            detail="Kudos not found or outside your campus"
        )

    return kudos


def notify_kudos_parties(
    db,
    kudos,
    message,
    notification_type,
    keep_kudos_reference=True
):
    for user_id in {kudos.giver_id, kudos.receiver_id}:
        db.add(
            Notification(
                user_id=user_id,
                kudos_id=kudos.id if keep_kudos_reference else None,
                notification_type=notification_type,
                message=message[:280]
            )
        )


def start_edit_period(kudos):
    if kudos.moderation_status in ["edit_required", "pending_review"]:
        raise HTTPException(
            409,
            "This Kudos is already in the moderation process"
        )

    now = datetime.now(timezone.utc)

    kudos.is_hidden = True
    kudos.moderation_status = "edit_required"
    kudos.hidden_at = now
    kudos.edit_deadline = now + timedelta(hours=24)
    kudos.edited_at = None


@router.get("/reports")
def get_reports(
    report_status: str = Query("all"),
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("campus_admin", "org_admin")
    )
):
    if report_status not in ["all", "open", "resolved"]:
        raise HTTPException(
            400,
            "Invalid report status filter"
        )

    giver = aliased(User)
    receiver = aliased(User)

    query = (
        db.query(Report, Kudos, User, giver, receiver)
        .join(Kudos, Report.kudos_id == Kudos.id)
        .join(User, Report.reporter_id == User.id)
        .join(giver, Kudos.giver_id == giver.id)
        .join(receiver, Kudos.receiver_id == receiver.id)
        .filter(Report.status != "withdrawn")
    )

    if report_status != "all":
        query = query.filter(
            Report.status == report_status
        )

    if current_user.role == "campus_admin":
        query = query.filter(
            (giver.campus == current_user.campus) |
            (receiver.campus == current_user.campus)
        )

    results = query.order_by(
        Report.created_at.desc(),
        Report.id.desc()
    ).all()

    return [
        {
            "report_id": report.id,
            "kudos_id": kudos.id,
            "message": kudos.message,
            "giver": giver_user.name,
            "giver_campus": giver_user.campus,
            "receiver": receiver_user.name,
            "receiver_campus": receiver_user.campus,
            "reporter": reporter.name,
            "reason": report.reason,
            "status": report.status,
            "resolution": report.resolution,
            "created_at": report.created_at,
            "moderation_status": kudos.moderation_status,
            "edit_deadline": (
                kudos.edit_deadline.isoformat()
                if kudos.edit_deadline else None
            )
        }
        for report, kudos, reporter, giver_user, receiver_user in results
    ]


@router.get("/pending-review")
def get_pending_review(
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("campus_admin", "org_admin")
    )
):
    giver = aliased(User)
    receiver = aliased(User)

    query = (
        db.query(Kudos, giver, receiver)
        .join(giver, Kudos.giver_id == giver.id)
        .join(receiver, Kudos.receiver_id == receiver.id)
        .filter(
            Kudos.moderation_status == "pending_review",
            Kudos.is_hidden == True,
            Kudos.withdrawn_at.is_(None)
        )
    )

    if current_user.role == "campus_admin":
        query = query.filter(
            (giver.campus == current_user.campus) |
            (receiver.campus == current_user.campus)
        )

    results = query.order_by(
        Kudos.edited_at.desc(),
        Kudos.id.desc()
    ).all()

    return [
        {
            "kudos_id": kudos.id,
            "message": kudos.message,
            "giver_id": kudos.giver_id,
            "giver": giver.name,
            "receiver_id": kudos.receiver_id,
            "receiver": receiver.name,
            "tags": [
                {"id": tag.id, "name": tag.name}
                for tag in kudos.tags
            ],
            "edited_at": (
                kudos.edited_at.isoformat()
                if kudos.edited_at else None
            )
        }
        for kudos, giver, receiver in results
    ]


@router.patch("/kudos/{kudos_id}/hide")
def hide_kudos(
    kudos_id: int,
    data: ResolveReportSchema | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("campus_admin", "org_admin")
    )
):
    kudos = get_scoped_kudos(db, kudos_id, current_user)

    start_edit_period(kudos)

    remark = data.resolution.strip() if data and data.resolution else ""

    message = (
        "An admin has hidden your Kudos. Please edit it within 24 hours. "
        "It will remain hidden until admin approval."
    )

    if remark:
        message += f" Admin remark: {remark}"

    notify_kudos_parties(
        db,
        kudos,
        message,
        "kudos_hidden"
    )

    try:
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(500, "Unable to hide Kudos")

    return {
        "message": "Kudos hidden successfully",
        "edit_deadline": kudos.edit_deadline.isoformat()
    }


@router.patch("/kudos/{kudos_id}/restore")
def restore_kudos(
    kudos_id: int,
    data: ResolveReportSchema | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("campus_admin", "org_admin")
    )
):
    kudos = get_scoped_kudos(db, kudos_id, current_user)

    if kudos.moderation_status == "pending_review":
        raise HTTPException(
            409,
            "This edited Kudos must be approved from Pending Review"
        )

    kudos.is_hidden = False
    kudos.moderation_status = "active"
    kudos.hidden_at = None
    kudos.edit_deadline = None

    remark = data.resolution.strip() if data and data.resolution else ""

    message = (
        "An admin has restored your Kudos. "
        "It is visible on the Kudos Wall again."
    )

    if remark:
        message += f" Admin remark: {remark}"

    notify_kudos_parties(
        db,
        kudos,
        message,
        "kudos_restored"
    )

    try:
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(500, "Unable to restore Kudos")

    return {"message": "Kudos restored successfully"}


@router.patch("/kudos/{kudos_id}/approve")
def approve_edited_kudos(
    kudos_id: int,
    data: ResolveReportSchema | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("campus_admin", "org_admin")
    )
):
    kudos = get_scoped_kudos(db, kudos_id, current_user)

    if kudos.moderation_status != "pending_review":
        raise HTTPException(
            409,
            "This Kudos is not waiting for review"
        )

    kudos.is_hidden = False
    kudos.moderation_status = "active"
    kudos.hidden_at = None
    kudos.edit_deadline = None

    remark = data.resolution.strip() if data and data.resolution else ""

    message = (
        "Your edited Kudos has been approved "
        "and restored to the Kudos Wall."
    )

    if remark:
        message += f" Admin remark: {remark}"

    notify_kudos_parties(
        db,
        kudos,
        message,
        "kudos_approved"
    )

    try:
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(500, "Unable to approve Kudos")

    return {"message": "Edited Kudos approved successfully"}


@router.patch("/reports/{report_id}/resolve")
def resolve_report(
    report_id: int,
    data: ResolveReportSchema,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("campus_admin", "org_admin")
    )
):
    report = db.query(Report).filter(
        Report.id == report_id
    ).first()

    if not report:
        raise HTTPException(404, "Report not found")

    if report.status != "open":
        raise HTTPException(400, "This report is not pending")

    kudos = get_scoped_kudos(
        db,
        report.kudos_id,
        current_user
    )

    remark = data.resolution.strip() if data.resolution else ""

    if data.action == "hide":
        start_edit_period(kudos)
        report.status = "resolved"

        message = (
            "An admin has hidden your Kudos. Please edit it within "
            "24 hours. It will remain hidden until admin approval."
        )
        notification_type = "kudos_hidden"

    elif data.action == "restore":
        if kudos.moderation_status == "pending_review":
            raise HTTPException(
                409,
                "This edited Kudos must be approved from Pending Review"
            )

        kudos.is_hidden = False
        kudos.moderation_status = "active"
        kudos.hidden_at = None
        kudos.edit_deadline = None
        report.status = "resolved"

        message = "An admin has restored your Kudos to the Kudos Wall."
        notification_type = "kudos_restored"

    elif data.action == "dismiss":
        report.status = "dismissed"

        message = (
            "An admin has reviewed the report and dismissed it. "
            "Your Kudos has not been removed."
        )
        notification_type = "report_dismissed"

    elif data.action == "delete":
        message = "An admin has permanently deleted this Kudos."

        notify_kudos_parties(
            db,
            kudos,
            message + (f" Admin remark: {remark}" if remark else ""),
            "kudos_deleted",
            keep_kudos_reference=False
        )

        try:
            db.query(Report).filter(
                Report.kudos_id == kudos.id
            ).delete(synchronize_session=False)

            db.delete(kudos)
            db.commit()
        except Exception:
            db.rollback()
            raise HTTPException(500, "Unable to delete Kudos")

        return {
            "message": "Kudos permanently deleted",
            "action": "delete"
        }

    if remark:
        message += f" Admin remark: {remark}"

    report.resolution = remark or data.action
    report.resolved_by = current_user.id

    notify_kudos_parties(
        db,
        kudos,
        message,
        notification_type
    )

    try:
        db.commit()
        db.refresh(report)
    except Exception:
        db.rollback()
        raise HTTPException(
            500,
            "Unable to update report"
        )

    return {
        "message": "Report updated successfully",
        "status": report.status,
        "action": data.action
    }
