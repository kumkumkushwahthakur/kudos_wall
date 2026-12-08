from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.models.kudos import Kudos
from app.schemas.kudos import KudosCreateSchema
from app.services.kudos_service import create_kudos

router = APIRouter(prefix="/api/kudos", tags=["Kudos"])


@router.post("/", status_code=201)
def give_kudos(
    data: KudosCreateSchema,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    kudos = create_kudos(
        db=db,
        giver=current_user,
        receiver_id=data.receiver_id,
        message=data.message,
        tag_ids=data.tag_ids
    )

    return {
        "message": "Kudos given successfully",
        "kudos_id": kudos.id
    }


@router.get("/")
def get_kudos_wall(
    campus: str = None,
    tag_id: int = None,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Kudos).options(
        joinedload(Kudos.giver),
        joinedload(Kudos.receiver),
        joinedload(Kudos.tags)
    ).filter(
        Kudos.is_hidden == False,
        Kudos.withdrawn_at.is_(None)
    )

    if campus:
        user_ids = db.query(User.id).filter(
            User.campus == campus
        ).subquery()

        query = query.filter(
            (Kudos.giver_id.in_(user_ids)) |
            (Kudos.receiver_id.in_(user_ids))
        )

    if tag_id:
        query = query.filter(
            Kudos.tags.any(id=tag_id)
        )

    total = query.count()

    items = query.order_by(
        Kudos.created_at.desc()
    ).offset((page - 1) * limit).limit(limit).all()

    return {
        "page": page,
        "limit": limit,
        "total": total,
        "kudos": [
            {
                "id": item.id,
                "giver_id": item.giver_id,
                "giver_name": item.giver.name,
                "giver_campus": item.giver.campus,
                "receiver_id": item.receiver_id,
                "receiver_name": item.receiver.name,
                "receiver_campus": item.receiver.campus,
                "message": item.message,
                "tags": [
                    {"id": tag.id, "name": tag.name}
                    for tag in item.tags
                ],
                "created_at": item.created_at
            }
            for item in items
        ]
    }


@router.delete("/{kudos_id}")
def withdraw_kudos(
    kudos_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    kudos = db.query(Kudos).filter(
        Kudos.id == kudos_id,
        Kudos.giver_id == current_user.id,
        Kudos.withdrawn_at.is_(None)
    ).first()

    if not kudos:
        raise HTTPException(404, "Kudos not found")

    created_at = kudos.created_at

    if created_at.tzinfo is None:
        created_at = created_at.replace(tzinfo=timezone.utc)

    now = datetime.now(timezone.utc)

    if now - created_at > timedelta(minutes=10):
        raise HTTPException(
            409,
            "Kudos can only be withdrawn within 10 minutes"
        )

    kudos.withdrawn_at = now
    db.commit()

    return {"message": "Kudos withdrawn successfully"}