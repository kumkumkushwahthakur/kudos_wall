
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, aliased

from app.database import get_db
from app.dependencies import require_roles
from app.models.user import User
from app.models.kudos import Kudos
from app.models.report import Report

router = APIRouter(prefix="/api/admin", tags=["Admin Moderation"])


@router.get("/reports")
def get_reports(
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("campus_admin", "org_admin")
    )
):
    giver = aliased(User)
    receiver = aliased(User)

    query = db.query(Report, Kudos, User, giver, receiver).join(
        Kudos, Report.kudos_id == Kudos.id
    ).join(
        User, Report.reporter_id == User.id
    ).join(
        giver, Kudos.giver_id == giver.id
    ).join(
        receiver, Kudos.receiver_id == receiver.id
    )

    if current_user.role == "campus_admin":
        query = query.filter(
            (giver.campus == current_user.campus) |
            (receiver.campus == current_user.campus)
        )

    results = query.order_by(Report.created_at.desc()).all()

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
            "created_at": report.created_at
        }
        for report, kudos, reporter, giver_user, receiver_user in results
    ]


@router.patch("/kudos/{kudos_id}/hide")
def hide_kudos(
    kudos_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("campus_admin", "org_admin")
    )
):
    giver = aliased(User)
    receiver = aliased(User)

    query = db.query(Kudos).join(
        giver, Kudos.giver_id == giver.id
    ).join(
        receiver, Kudos.receiver_id == receiver.id
    ).filter(Kudos.id == kudos_id)

    if current_user.role == "campus_admin":
        query = query.filter(
            (giver.campus == current_user.campus) |
            (receiver.campus == current_user.campus)
        )

    kudos = query.first()

    if not kudos:
        raise HTTPException(404, "Kudos not found or outside your campus")

    kudos.is_hidden = True
    db.commit()

    return {"message": "Kudos hidden successfully"}


@router.patch("/kudos/{kudos_id}/restore")
def restore_kudos(
    kudos_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("campus_admin", "org_admin")
    )
):
    giver = aliased(User)
    receiver = aliased(User)

    query = db.query(Kudos).join(
        giver, Kudos.giver_id == giver.id
    ).join(
        receiver, Kudos.receiver_id == receiver.id
    ).filter(Kudos.id == kudos_id)

    if current_user.role == "campus_admin":
        query = query.filter(
            (giver.campus == current_user.campus) |
            (receiver.campus == current_user.campus)
        )

    kudos = query.first()

    if not kudos:
        raise HTTPException(404, "Kudos not found or outside your campus")

    kudos.is_hidden = False
    db.commit()

    return {"message": "Kudos restored successfully"}
