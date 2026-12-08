
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.models.kudos import Kudos

router = APIRouter(prefix="/api/users", tags=["People"])


@router.get("/search")
def search_people(
    search: str = Query("", max_length=100),
    campus: str = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(User).filter(
        User.is_active == True,
        User.id != current_user.id
    )

    if search.strip():
        query = query.filter(
            User.name.ilike(f"%{search.strip()}%")
        )

    if campus:
        query = query.filter(User.campus == campus)

    users = query.order_by(User.name).limit(30).all()

    return [
        {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "campus": user.campus,
            "role": user.role
        }
        for user in users
    ]


@router.get("/{user_id}")
def get_user_profile(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user = db.query(User).filter(
        User.id == user_id,
        User.is_active == True
    ).first()

    if not user:
        from fastapi import HTTPException
        raise HTTPException(404, "User not found")

    received = db.query(Kudos).filter(
        Kudos.receiver_id == user_id,
        Kudos.is_hidden == False,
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
