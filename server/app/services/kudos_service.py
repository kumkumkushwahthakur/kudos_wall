
from zoneinfo import ZoneInfo
INDIA_TZ = ZoneInfo("Asia/Kolkata")

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Body
from pydantic import BaseModel, Field
from sqlalchemy import func, or_
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.dependencies import get_current_user

from app.models.user import User
from app.models.kudos import Kudos
from app.models.tag import Tag
from app.models.report import Report
from app.models.notification import Notification
from app.schemas.kudos import KudosCreateSchema



def get_week_details(current_time=None):
    now = current_time or datetime.now(INDIA_TZ)

    if now.tzinfo is None:
        now = now.replace(tzinfo=INDIA_TZ)
    else:
        now = now.astimezone(INDIA_TZ)

    monday = now - timedelta(days=now.weekday())
    monday = monday.replace(
        hour=0,
        minute=0,
        second=0,
        microsecond=0
    )

    next_monday = monday + timedelta(days=7)
    week_key = now.strftime("%G-W%V")

    return (
        monday.astimezone(timezone.utc),
        next_monday.astimezone(timezone.utc),
        week_key
    )


def create_kudos(
    db: Session,
    giver: User,
    receiver_id: int,
    message: str,
    tag_ids: list
):
    if giver.id == receiver_id:
        raise HTTPException(
            status_code=422,
            detail="You cannot give kudos to yourself"
        )

    receiver = db.query(User).filter(
        User.id == receiver_id,
        User.is_active.is_(True)
    ).first()

    if not receiver:
        raise HTTPException(
            status_code=404,
            detail="Receiver not found"
        )

    if not isinstance(message, str):
        raise HTTPException(
            status_code=422,
            detail="Message must be text"
        )

    message = message.strip()

    if not 10 <= len(message) <= 280:
        raise HTTPException(
            status_code=422,
            detail="Message must be 10 to 280 characters"
        )

    if not isinstance(tag_ids, list) or not 1 <= len(tag_ids) <= 3:
        raise HTTPException(
            status_code=422,
            detail="Select between 1 and 3 tags"
        )

    if len(tag_ids) != len(set(tag_ids)):
        raise HTTPException(
            status_code=422,
            detail="Duplicate tags are not allowed"
        )

    tags = db.query(Tag).filter(
        Tag.id.in_(tag_ids),
        Tag.is_active.is_(True)
    ).all()

    if len(tags) != len(tag_ids):
        raise HTTPException(
            status_code=422,
            detail="One or more tags are invalid or inactive"
        )

    locked_giver = db.query(User).filter(
        User.id == giver.id
    ).with_for_update().first()

    if not locked_giver:
        raise HTTPException(
            status_code=401,
            detail="Giver not found"
        )

    _, _, week_key = get_week_details()

    weekly_kudos = db.query(Kudos).filter(
        Kudos.giver_id == giver.id,
        Kudos.week_key == week_key,
        Kudos.withdrawn_at.is_(None)
    ).count()

    if weekly_kudos >= 5:
        raise HTTPException(
            status_code=409,
            detail="Your weekly kudos limit of 5 is reached"
        )

    same_pair_count = db.query(Kudos).filter(
        Kudos.giver_id == giver.id,
        Kudos.receiver_id == receiver.id,
        Kudos.week_key == week_key,
        Kudos.withdrawn_at.is_(None)
    ).count()

    if same_pair_count >= 2:
        raise HTTPException(
            status_code=409,
            detail="You can give the same person only 2 kudos per week"
        )

    try:
        kudos = Kudos(
            giver_id=giver.id,
            receiver_id=receiver.id,
            message=message,
            week_key=week_key,
            tags=tags
        )

        db.add(kudos)
        db.flush()

        notification = Notification(
            user_id=receiver.id,
            kudos_id=kudos.id,
            notification_type="kudos_received",
            message=f"{giver.name} appreciated you!"
        )

        db.add(notification)
        db.commit()
        db.refresh(kudos)

        return kudos

    except Exception:
        db.rollback()
        raise