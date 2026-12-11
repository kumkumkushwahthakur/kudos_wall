
from typing import Optional

from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.models.kudos import Kudos


router = APIRouter(
    prefix="/api/users",
    tags=["People"]
)


# All available campuses
CAMPUSES = [
    "Sarjapur",
    "Pune",
    "Dantewada",
    "Jashpur",
    "Raipur",
    "Kishanganj",
    "Himachal Pradesh"
]


# ==========================================
# CAMPUS STATISTICS
# ==========================================

@router.get("/campus-stats")
def get_campus_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    results = db.query(
        User.campus,
        func.count(User.id).label("count")
    ).filter(
        User.is_active.is_(True),
        User.campus.isnot(None),
        User.campus != ""
    ).group_by(
        User.campus
    ).all()

    count_map = {
        campus.strip(): count
        for campus, count in results
        if campus
    }

    return [
        {
            "campus": campus,
            "count": count_map.get(campus, 0)
        }
        for campus in CAMPUSES
    ]


# ==========================================
# SEARCH COMMUNITY MEMBERS
# ==========================================

@router.get("/search")
def search_people(
    search: str = Query("", max_length=100),
    campus: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    query = db.query(User).filter(
        User.is_active.is_(True),

        # Do not show logged-in user
        User.id != current_user.id
    )

    # Search by name
    if search.strip():
        query = query.filter(
            User.name.ilike(f"%{search.strip()}%")
        )

    # Filter by campus
    if campus and campus != "All Campuses":
        query = query.filter(
            User.campus == campus
        )

    users = query.order_by(
        User.name.asc()
    ).limit(100).all()

    user_ids = [user.id for user in users]

    kudos_counts = {}

    # Calculate kudos received by each member
    if user_ids:

        counts = db.query(
            Kudos.receiver_id,
            func.count(Kudos.id).label("total")
        ).filter(
            Kudos.receiver_id.in_(user_ids),
            Kudos.is_hidden.is_(False),
            Kudos.withdrawn_at.is_(None)
        ).group_by(
            Kudos.receiver_id
        ).all()

        kudos_counts = {
            receiver_id: total
            for receiver_id, total in counts
        }

    return [
        {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "campus": user.campus,
            "role": user.role,
            "kudos_received": kudos_counts.get(user.id, 0)
        }
        for user in users
    ]


# ==========================================
# INDIVIDUAL USER PROFILE
# ==========================================

@router.get("/{user_id}")
def get_user_profile(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    user = db.query(User).filter(
        User.id == user_id,
        User.is_active.is_(True)
    ).first()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    received = db.query(Kudos).filter(
        Kudos.receiver_id == user_id,
        Kudos.is_hidden.is_(False),
        Kudos.withdrawn_at.is_(None)
    ).count()

    given = db.query(Kudos).filter(
        Kudos.giver_id == user_id,
        Kudos.withdrawn_at.is_(None)
    ).count()

    return {
        "id": user.id,
        "name": user.name,
        "campus": user.campus,
        "role": user.role,
        "kudos_received": received,
        "kudos_given": given
    }