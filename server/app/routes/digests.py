from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_roles
from app.models.user import User
from app.models.digest import WeeklyDigest
from app.services.digest_service import generate_digest

router = APIRouter(prefix="/api/digests", tags=["Weekly Digests"])


@router.post("/generate")
def create_digest(
    campus: str = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("campus_admin", "org_admin")
    )
):
    if current_user.role == "campus_admin":
        if campus and campus != current_user.campus:
            raise HTTPException(403, "You can only generate your campus digest")

        campus = current_user.campus

    digest = generate_digest(db, campus)

    return {
        "message": "Digest generated successfully",
        "id": digest.id,
        "week": digest.week_key,
        "campus": digest.campus_name,
        "total_kudos": digest.total_kudos,
        "distinct_givers": digest.distinct_givers,
        "top_receivers": digest.top_receivers,
        "top_givers": digest.top_givers,
        "tag_of_week": digest.tag_of_week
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
        {
            "id": item.id,
            "week": item.week_key,
            "campus": item.campus_name,
            "total_kudos": item.total_kudos,
            "distinct_givers": item.distinct_givers,
            "top_receivers": item.top_receivers,
            "top_givers": item.top_givers,
            "tag_of_week": item.tag_of_week,
            "generated_at": item.generated_at
        }
        for item in digests
    ]