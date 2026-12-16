
from typing import Optional, Literal

from fastapi import APIRouter, Depends, Query, HTTPException, status
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import get_db
from app.dependencies import get_current_user, require_roles
from app.models.user import User
from app.models.kudos import Kudos
from app.security import hash_password


router = APIRouter(
    prefix="/api/users",
    tags=["People"]
)


CAMPUSES = [
    "Sarjapur",
    "Pune",
    "Dantewada",
    "Jashpur",
    "Raipur",
    "Kishanganj",
    "Himachal Pradesh"
]


class RoleUpdateSchema(BaseModel):
    role: Literal["member", "campus_admin", "org_admin"]


class CreateAdminSchema(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    campus: str = Field(min_length=1, max_length=100)
    password: str = Field(min_length=8, max_length=128)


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
        User.id != current_user.id
    )

    if search.strip():
        query = query.filter(
            User.name.ilike(f"%{search.strip()}%")
        )

    if campus and campus != "All Campuses":
        query = query.filter(
            User.campus == campus
        )

    users = query.order_by(
        User.name.asc()
    ).limit(100).all()

    user_ids = [user.id for user in users]

    kudos_counts = {}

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
# UPDATE USER ROLE
# ORGANIZATION ADMIN ONLY
# ==========================================

@router.patch("/{user_id}/role")
def update_user_role(
    user_id: int,
    data: RoleUpdateSchema,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("org_admin"))
):
    if user_id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot change your own role"
        )

    user = db.query(User).filter(
        User.id == user_id,
        User.is_active.is_(True)
    ).first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    user.role = data.role

    db.commit()
    db.refresh(user)

    return {
        "message": "User role updated successfully",
        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "campus": user.campus,
            "role": user.role
        }
    }


# ==========================================
# CREATE ORGANIZATION ADMIN
# ORGANIZATION ADMIN ONLY
# ==========================================

@router.post("/create-admin", status_code=status.HTTP_201_CREATED)
def create_organization_admin(
    data: CreateAdminSchema,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("org_admin"))
):
    email = str(data.email).lower().strip()

    existing_user = db.query(User).filter(
        User.email == email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered"
        )

    campus = data.campus.strip()

    if campus not in CAMPUSES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid campus"
        )

    new_admin = User(
        name=data.name.strip(),
        email=email,
        campus=campus,
        password_hash=hash_password(data.password),
        role="org_admin",
        is_active=True
    )

    try:
        db.add(new_admin)
        db.commit()
        db.refresh(new_admin)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not create Organization Admin"
        )

    return {
        "message": "Organization Admin created successfully",
        "user": {
            "id": new_admin.id,
            "name": new_admin.name,
            "email": new_admin.email,
            "campus": new_admin.campus,
            "role": new_admin.role
        }
    }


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
            status_code=status.HTTP_404_NOT_FOUND,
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
