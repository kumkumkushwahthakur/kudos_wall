from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.tag import Tag

router = APIRouter(prefix="/api/tags", tags=["Tags"])


@router.get("/")
def get_tags(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    tags = db.query(Tag).filter(
        Tag.is_active == True
    ).order_by(Tag.name).all()

    return [
        {"id": tag.id, "name": tag.name}
        for tag in tags
    ]
