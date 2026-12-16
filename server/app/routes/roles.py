
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field
from typing import Literal

from app.database import get_db
from app.dependencies import require_roles
from app.models.user import User


router = APIRouter(prefix="/api/roles", tags=["Role Management"])


class RoleUpdateSchema(BaseModel):
    role: Literal["member", "campus_admin", "org_admin"]


class UserStatusSchema(BaseModel):
    is_active: bool


@router.get("/users")
def get_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("org_admin"))
):
    users = db.query(User).order_by(User.name).all()

    return [
        {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "campus": user.campus,
            "role": user.role,
            "is_active": user.is_active
        }
        for user in users
    ]


@router.patch("/{user_id}")
def change_user_role(
    user_id: int,
    data: RoleUpdateSchema,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("org_admin"))
):
    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        raise HTTPException(404, "User not found")

    if user.id == current_user.id and data.role != "org_admin":
        raise HTTPException(
            409,
            "You cannot remove your own org admin role"
        )

    user.role = data.role
    db.commit()

    return {
        "message": "User role updated successfully",
        "role": user.role
    }


@router.patch("/{user_id}/status")
def change_user_status(
    user_id: int,
    data: UserStatusSchema,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("org_admin"))
):
    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        raise HTTPException(404, "User not found")

    if user.id == current_user.id and not data.is_active:
        raise HTTPException(
            409,
            "You cannot deactivate your own account"
        )

    user.is_active = data.is_active
    db.commit()

    return {
        "message": "User status updated successfully",
        "is_active": user.is_active
    }
