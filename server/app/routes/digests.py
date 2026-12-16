
from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_roles
from app.models.user import User
from app.models.digest import WeeklyDigest
from app.models.campus import Campus
from app.services.digest_service import generate_digest


router = APIRouter(
    prefix="/api/digests",
    tags=["Weekly Digests"]
)


def digest_response(item):
    return {
        "id": item.id,
        "week": item.week_key,
        "period_type": item.period_type or "weekly",
        "start_date": item.start_date,
        "end_date": item.end_date,
        "period_label": item.period_label or item.week_key,
        "campus": item.campus_name,
        "total_kudos": item.total_kudos,
        "distinct_givers": item.distinct_givers,
        "participating_members": item.participating_members,
        "campus_winners": item.campus_winners or [],
        "top_receivers": item.top_receivers or [],
        "top_givers": item.top_givers or [],
        "tag_of_week": item.tag_of_week,
        "generated_at": item.generated_at
    }


@router.post("/generate")
def create_digest(
    period_type: str = "weekly",
    start_date: date = None,
    end_date: date = None,
    campus: str = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("campus_admin", "org_admin")
    )
):
    allowed_periods = {
        "weekly",
        "monthly",
        "yearly",
        "custom"
    }

    if period_type not in allowed_periods:
        raise HTTPException(
            status_code=422,
            detail="Invalid digest period."
        )

    if period_type == "custom":
        if not start_date or not end_date:
            raise HTTPException(
                status_code=422,
                detail="Start date and end date are required for custom digest."
            )

        if end_date < start_date:
            raise HTTPException(
                status_code=422,
                detail="End date cannot be before start date."
            )

    if current_user.role == "campus_admin":
        campus = current_user.campus

        if not campus:
            raise HTTPException(
                status_code=400,
                detail="Your account is not assigned to a campus."
            )

    elif campus is not None:
        campus = campus.strip()

        if not campus:
            raise HTTPException(
                status_code=422,
                detail="Invalid campus name."
            )

        existing_campus = db.query(Campus).filter(
            Campus.name.ilike(campus),
            Campus.is_active.is_(True)
        ).first()

        if not existing_campus:
            raise HTTPException(
                status_code=404,
                detail="Active campus not found."
            )

        campus = existing_campus.name

    try:
        digest, action = generate_digest(
            db=db,
            campus_name=campus,
            period_type=period_type,
            start_date=start_date,
            end_date=end_date
        )
    except ValueError as error:
        raise HTTPException(
            status_code=422,
            detail=str(error)
        )

    messages = {
        "created": "New digest generated successfully!",
        "updated": "Digest updated successfully!",
        "already_up_to_date": "Digest is already up to date. No changes were needed."
    }

    return {
        "message": messages[action],
        "action": action,
        **digest_response(digest)
    }


@router.get("/")
def get_digests(
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("campus_admin", "org_admin")
    )
):
    query = db.query(WeeklyDigest)

    if current_user.role == "campus_admin":
        query = query.filter(
            WeeklyDigest.campus_name == current_user.campus
        )

    digests = query.order_by(
        WeeklyDigest.generated_at.desc()
    ).all()

    return [
        digest_response(item)
        for item in digests
    ]


@router.delete("/{digest_id}")
def delete_digest(
    digest_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("campus_admin", "org_admin")
    )
):
    digest = db.query(WeeklyDigest).filter(
        WeeklyDigest.id == digest_id
    ).first()

    if not digest:
        raise HTTPException(
            status_code=404,
            detail="Digest not found."
        )

    if current_user.role == "campus_admin":
        if digest.campus_name != current_user.campus:
            raise HTTPException(
                status_code=403,
                detail="You can only delete your own campus digests."
            )

    db.delete(digest)
    db.commit()

    return {
        "message": "Digest deleted successfully."
    }
