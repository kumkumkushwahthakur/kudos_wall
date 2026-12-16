
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_roles
from app.models.user import User
from app.models.campus import Campus

router = APIRouter(prefix="/api/campuses", tags=["Campuses"])


class CampusCreateSchema(BaseModel):
    name: str = Field(min_length=1, max_length=100)


@router.get("/")
def get_campuses(db: Session = Depends(get_db)):
    campuses = db.query(Campus).filter(
        Campus.is_active == True
    ).order_by(Campus.name).all()

    return [
        {"id": campus.id, "name": campus.name}
        for campus in campuses
    ]


@router.get("/all")
def get_all_campuses(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("org_admin"))
):
    campuses = db.query(Campus).order_by(Campus.name).all()

    return [
        {
            "id": campus.id,
            "name": campus.name,
            "is_active": campus.is_active
        }
        for campus in campuses
    ]


@router.post("/", status_code=201)
def create_campus(
    data: CampusCreateSchema,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("org_admin"))
):
    name = data.name.strip()

    if not name:
        raise HTTPException(422, "Campus name is required")

    existing = db.query(Campus).filter(
        Campus.name.ilike(name)
    ).first()

    if existing:
        raise HTTPException(409, "Campus already exists")

    campus = Campus(name=name)
    db.add(campus)
    db.commit()
    db.refresh(campus)

    return {
        "message": "Campus created",
        "id": campus.id,
        "name": campus.name
    }


@router.patch("/{campus_id}/deactivate")
def deactivate_campus(
    campus_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("org_admin"))
):
    campus = db.query(Campus).filter(
        Campus.id == campus_id
    ).first()

    if not campus:
        raise HTTPException(404, "Campus not found")

    campus.is_active = False
    db.commit()

    return {"message": "Campus deactivated"}


@router.patch("/{campus_id}/activate")
def activate_campus(
    campus_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("org_admin"))
):
    campus = db.query(Campus).filter(
        Campus.id == campus_id
    ).first()

    if not campus:
        raise HTTPException(404, "Campus not found")

    campus.is_active = True
    db.commit()

    return {"message": "Campus activated"}
