from collections import defaultdict

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.models.kudos import Kudos
from app.services.kudos_service import get_week_details

router = APIRouter(prefix="/api/reciprocity", tags=["Reciprocity"])


@router.get("/")
def get_reciprocity(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    _, _, week_key = get_week_details()

    kudos_items = db.query(Kudos).filter(
        Kudos.week_key == week_key,
        Kudos.is_hidden == False,
        Kudos.withdrawn_at.is_(None)
    ).all()

    pair_counts = defaultdict(int)

    for item in kudos_items:
        pair_counts[(item.giver_id, item.receiver_id)] += 1

    reciprocal_pairs = []

    checked = set()

    for giver_id, receiver_id in pair_counts:
        pair = tuple(sorted((giver_id, receiver_id)))

        if pair in checked:
            continue

        checked.add(pair)

        forward = pair_counts[(giver_id, receiver_id)]
        backward = pair_counts[(receiver_id, giver_id)]

        if forward >= 2 and backward >= 2:
            first = db.query(User).filter(User.id == giver_id).first()
            second = db.query(User).filter(User.id == receiver_id).first()

            reciprocal_pairs.append({
                "first_user": first.name if first else None,
                "second_user": second.name if second else None,
                "first_to_second": forward,
                "second_to_first": backward
            })

    return {
        "week": week_key,
        "reciprocal_pairs": reciprocal_pairs
    }

