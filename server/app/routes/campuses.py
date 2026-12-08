from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_roles
from app.models.user import User
from app.models.campus import Campus

router = APIRouter(prefix="/api/campuses", tags=["Campuses"])


@router.get("/")
def get_campuses(db: Session = Depends(get_db)):
    campuses = db.query(Campus).filter(
        Campus.is_active == True
    ).order_by(Campus.name).all()

    return [
        {"id": campus.id, "name": campus.name}
        for campus in campuses
    ]


@router.post("/", status_code=201)
def create_campus(
    data: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("org_admin"))
):
    name = data.get("name", "").strip()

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

    return {"message": "Campus created", "id": campus.id, "name": campus.name}


@router.patch("/{campus_id}/deactivate")
def deactivate_campus(
    campus_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("org_admin"))
):
    campus = db.query(Campus).filter(Campus.id == campus_id).first()

    if not campus:
        raise HTTPException(404, "Campus not found")

    campus.is_active = False
    db.commit()

    return {"message": "Campus deactivated"}