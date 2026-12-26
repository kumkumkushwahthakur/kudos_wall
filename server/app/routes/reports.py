
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session, aliased

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.models.kudos import Kudos
from app.models.report import Report


router = APIRouter(prefix="/api/reports", tags=["Reports"])


class ReportCreateSchema(BaseModel):
    kudos_id: int
    reason: str = Field(min_length=5, max_length=500)


class ReportResolveSchema(BaseModel):
    resolution: str


def require_moderator(current_user):
    if current_user.role not in ["campus_admin", "org_admin"]:
        raise HTTPException(
            status_code=403,
            detail="You do not have permission to manage reports"
        )


def apply_campus_scope(query, receiver, current_user):
    if current_user.role == "campus_admin":
        query = query.filter(
            receiver.campus == current_user.campus
        )

    return query


def get_scoped_report(db, report_id, current_user):
    receiver = aliased(User)

    query = (
        db.query(Report)
        .join(Kudos, Report.kudos_id == Kudos.id)
        .join(receiver, Kudos.receiver_id == receiver.id)
        .filter(Report.id == report_id)
    )

    query = apply_campus_scope(query, receiver, current_user)

    return query.first()


@router.post("/")
def create_report(
    data: ReportCreateSchema,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    kudos = db.query(Kudos).filter(
        Kudos.id == data.kudos_id
    ).first()

    if not kudos:
        raise HTTPException(
            status_code=404,
            detail="Kudos not found"
        )

    if kudos.giver_id == current_user.id:
        raise HTTPException(
            status_code=400,
            detail="You cannot report your own Kudos"
        )

    existing_report = db.query(Report).filter(
        Report.kudos_id == data.kudos_id,
        Report.reporter_id == current_user.id
    ).first()

    if existing_report:
        if existing_report.status == "open":
            raise HTTPException(
                status_code=409,
                detail="You have already reported this kudos"
            )

        # Reopen an existing report instead of creating a duplicate.
        existing_report.reason = data.reason.strip()
        existing_report.status = "open"
        existing_report.resolution = None
        existing_report.resolved_by = None

        try:
            db.commit()
            db.refresh(existing_report)
        except Exception:
            db.rollback()
            raise HTTPException(
                status_code=500,
                detail="Unable to submit report"
            )

        return {
            "message": "Report submitted successfully",
            "report_id": existing_report.id,
            "kudos_id": existing_report.kudos_id,
            "status": "open"
        }

    report = Report(
        kudos_id=data.kudos_id,
        reporter_id=current_user.id,
        reason=data.reason.strip(),
        status="open"
    )

    db.add(report)

    try:
        db.commit()
        db.refresh(report)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Unable to submit report"
        )

    return {
        "message": "Report submitted successfully",
        "report_id": report.id,
        "kudos_id": report.kudos_id,
        "status": "open"
    }


@router.get("/my")
def get_my_reports(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    reports = db.query(Report).filter(
        Report.reporter_id == current_user.id,
        Report.status == "open"
    ).all()

    return {
        "kudos_ids": [
            report.kudos_id for report in reports
        ]
    }


@router.patch("/my/{kudos_id}/withdraw")
def withdraw_my_report(
    kudos_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    report = db.query(Report).filter(
        Report.kudos_id == kudos_id,
        Report.reporter_id == current_user.id
    ).first()

    if not report:
        raise HTTPException(
            status_code=404,
            detail="Your report was not found"
        )

    if report.status == "withdrawn":
        raise HTTPException(
            status_code=400,
            detail="This report has already been withdrawn"
        )

    if report.status != "open":
        raise HTTPException(
            status_code=400,
            detail="This report has already been reviewed and cannot be reverted"
        )

    report.status = "withdrawn"

    try:
        db.commit()
        db.refresh(report)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to withdraw report"
        )

    return {
        "message": "Your report has been withdrawn successfully",
        "kudos_id": kudos_id,
        "status": report.status
    }


@router.get("/")
def get_reports(
    report_status: str = "all",
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    require_moderator(current_user)

    allowed_statuses = [
        "all",
        "open",
        "resolved",
        "dismissed"
    ]

    if report_status not in allowed_statuses:
        raise HTTPException(
            status_code=400,
            detail="Invalid report status"
        )

    receiver = aliased(User)
    giver = aliased(User)
    reporter = aliased(User)

    base_query = (
        db.query(Report)
        .join(Kudos, Report.kudos_id == Kudos.id)
        .join(receiver, Kudos.receiver_id == receiver.id)
        .filter(Report.status != "withdrawn")
    )

    base_query = apply_campus_scope(
        base_query,
        receiver,
        current_user
    )

    pending_count = base_query.filter(
        Report.status == "open"
    ).count()

    reviewed_count = base_query.filter(
        Report.status.in_(["resolved", "dismissed"])
    ).count()

    hidden_query = (
        db.query(Kudos.id)
        .join(receiver, Kudos.receiver_id == receiver.id)
        .filter(Kudos.is_hidden.is_(True))
    )

    hidden_query = apply_campus_scope(
        hidden_query,
        receiver,
        current_user
    )

    hidden_count = hidden_query.distinct().count()

    query = (
        db.query(Report, Kudos, reporter, giver, receiver)
        .join(Kudos, Report.kudos_id == Kudos.id)
        .join(reporter, Report.reporter_id == reporter.id)
        .join(giver, Kudos.giver_id == giver.id)
        .join(receiver, Kudos.receiver_id == receiver.id)
        .filter(Report.status != "withdrawn")
    )

    query = apply_campus_scope(
        query,
        receiver,
        current_user
    )

    if report_status != "all":
        query = query.filter(
            Report.status == report_status
        )

    results = query.order_by(
        Report.created_at.desc()
    ).all()

    reports = []

    for report, kudos, reporter_user, giver_user, receiver_user in results:
        reports.append({
            "id": report.id,
            "kudos_id": kudos.id,
            "reason": report.reason,
            "status": report.status,
            "resolution": report.resolution,
            "created_at": report.created_at,
            "reporter": {
                "id": reporter_user.id,
                "name": reporter_user.name,
                "campus": reporter_user.campus
            },
            "giver": {
                "id": giver_user.id,
                "name": giver_user.name
            },
            "receiver": {
                "id": receiver_user.id,
                "name": receiver_user.name,
                "campus": receiver_user.campus
            },
            "kudos": {
                "id": kudos.id,
                "message": kudos.message,
                "is_hidden": kudos.is_hidden,
                "created_at": kudos.created_at
            }
        })

    return {
        "stats": {
            "pending": pending_count,
            "reviewed": reviewed_count,
            "hidden": hidden_count
        },
        "reports": reports
    }


@router.patch("/{report_id}/resolve")
def resolve_report(
    report_id: int,
    data: ReportResolveSchema,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    require_moderator(current_user)

    if data.resolution not in ["hide", "dismiss"]:
        raise HTTPException(
            status_code=400,
            detail="Resolution must be hide or dismiss"
        )

    report = get_scoped_report(
        db,
        report_id,
        current_user
    )

    if not report:
        raise HTTPException(
            status_code=404,
            detail="Report not found"
        )

    if report.status != "open":
        raise HTTPException(
            status_code=400,
            detail="This report is not pending"
        )

    kudos = db.query(Kudos).filter(
        Kudos.id == report.kudos_id
    ).first()

    if data.resolution == "hide":
        kudos.is_hidden = True
        report.status = "resolved"
    else:
        report.status = "dismissed"

    report.resolution = data.resolution
    report.resolved_by = current_user.id

    try:
        db.commit()
        db.refresh(report)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to resolve report"
        )

    return {
        "message": (
            "Kudos hidden and report resolved"
            if data.resolution == "hide"
            else "Report dismissed successfully"
        ),
        "status": report.status,
        "resolution": report.resolution
    }


@router.patch("/kudos/{kudos_id}/restore")
def restore_kudos(
    kudos_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    require_moderator(current_user)

    receiver = aliased(User)

    query = (
        db.query(Kudos)
        .join(receiver, Kudos.receiver_id == receiver.id)
        .filter(Kudos.id == kudos_id)
    )

    query = apply_campus_scope(
        query,
        receiver,
        current_user
    )

    kudos = query.first()

    if not kudos:
        raise HTTPException(
            status_code=404,
            detail="Kudos not found"
        )

    if not kudos.is_hidden:
        raise HTTPException(
            status_code=400,
            detail="This kudos is already visible"
        )

    kudos.is_hidden = False

    try:
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to restore kudos"
        )

    return {
        "message": "Kudos restored successfully"
    }
