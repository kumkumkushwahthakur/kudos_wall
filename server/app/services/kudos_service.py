from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.user import User
from app.models.kudos import Kudos
from app.models.tag import Tag  
from app.models.notification import Notification

INDIA_TZ = ZoneInfo("Asia/Kolkata")


def get_week_details():
    now = datetime.now(INDIA_TZ)
    monday = now - timedelta(days=now.weekday())
    monday = monday.replace(hour=0, minute=0, second=0, microsecond=0)

    sunday = monday + timedelta(days=7)

    week_key = now.strftime("%G-W%V")

    return monday.astimezone(timezone.utc), sunday.astimezone(timezone.utc), week_key


def create_kudos(
    db: Session,
    giver: User,
    receiver_id: int,
    message: str,
    tag_ids: list
):
    if giver.id == receiver_id:
        raise HTTPException(422, "You cannot give kudos to yourself")

    receiver = db.query(User).filter(
        User.id == receiver_id,
        User.is_active == True
    ).first()

    if not receiver:
        raise HTTPException(404, "Receiver not found")

    message = message.strip()

    if len(message) < 10 or len(message) > 280:
        raise HTTPException(422, "Message must be 10 to 280 characters")

    if len(tag_ids) != len(set(tag_ids)):
        raise HTTPException(422, "Duplicate tags are not allowed")

    tags = db.query(Tag).filter(
        Tag.id.in_(tag_ids),
        Tag.is_active == True
    ).all()

    if len(tags) != len(tag_ids):
        raise HTTPException(422, "One or more tags are invalid")

    week_start, week_end, week_key = get_week_details()

    weekly_kudos = db.query(Kudos).filter(
        Kudos.giver_id == giver.id,
        Kudos.week_key == week_key,
        Kudos.withdrawn_at.is_(None)
    ).count()

    if weekly_kudos >= 5:
        raise HTTPException(409, "Your weekly kudos limit of 5 is reached")

    same_pair_count = db.query(Kudos).filter(
        Kudos.giver_id == giver.id,
        Kudos.receiver_id == receiver.id,
        Kudos.week_key == week_key,
        Kudos.withdrawn_at.is_(None)
    ).count()

    if same_pair_count >= 2:
        raise HTTPException(
            409,
            "You can give the same person only 2 kudos per week"
        )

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