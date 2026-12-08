from collections import Counter, defaultdict

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.user import User
from app.models.kudos import Kudos
from app.models.digest import WeeklyDigest
from app.models.tag import Tag
from app.services.kudos_service import get_week_details


def generate_digest(db: Session, campus_name=None):
    _, _, week_key = get_week_details()

    query = db.query(Kudos).filter(
        Kudos.week_key == week_key,
        Kudos.is_hidden == False,
        Kudos.withdrawn_at.is_(None)
    )

    if campus_name:
        giver = User.__table__.alias("digest_giver")
        receiver = User.__table__.alias("digest_receiver")

        query = query.join(
            giver, Kudos.giver_id == giver.c.id
        ).join(
            receiver, Kudos.receiver_id == receiver.c.id
        ).filter(
            (giver.c.campus == campus_name) |
            (receiver.c.campus == campus_name)
        )

    kudos_items = query.all()

    receiver_counts = Counter()
    giver_counts = Counter()
    distinct_givers = defaultdict(set)
    tag_counts = Counter()

    for item in kudos_items:
        receiver_counts[item.receiver_id] += 1
        giver_counts[item.giver_id] += 1
        distinct_givers[item.receiver_id].add(item.giver_id)

        for tag in item.tags:
            tag_counts[tag.name] += 1

    def get_top_users(counts):
        result = []

        for user_id, count in counts.most_common(3):
            user = db.query(User).filter(User.id == user_id).first()

            if user:
                result.append({
                    "user_id": user.id,
                    "name": user.name,
                    "campus": user.campus,
                    "count": count
                })

        return result

    top_receivers = get_top_users(receiver_counts)
    top_givers = get_top_users(giver_counts)

    tag_of_week = (
        tag_counts.most_common(1)[0][0]
        if tag_counts else None
    )

    existing = db.query(WeeklyDigest).filter(
        WeeklyDigest.week_key == week_key,
        WeeklyDigest.campus_name == campus_name
    ).first()

    if existing:
        db.delete(existing)
        db.flush()

    digest = WeeklyDigest(
        week_key=week_key,
        campus_name=campus_name,
        total_kudos=len(kudos_items),
        distinct_givers=len(set(item.giver_id for item in kudos_items)),
        top_receivers=top_receivers,
        top_givers=top_givers,
        tag_of_week=tag_of_week
    )

    db.add(digest)
    db.commit()
    db.refresh(digest)

    return digest
