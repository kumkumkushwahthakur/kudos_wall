    from collections import defaultdict

    from fastapi import APIRouter, Depends, Query
    from sqlalchemy.orm import Session

    from app.database import get_db
    from appgit merge origin/main.dependencies import get_current_user
    from app.models.user import User
    from app.models.kudos import Kudos
    from app.services.kudos_service import get_week_details

    router = APIRouter(prefix="/api/leaderboard", tags=["Leaderboard"])


    @router.get("/")
    def get_leaderboard(
        campus: str = None,
        db: Session = Depends(get_db),
        current_user: User = Depends(get_current_user)
    ):
        _, _, week_key = get_week_details()

        query = db.query(Kudos).filter(
            Kudos.week_key == week_key,
            Kudos.is_hidden == False,
            Kudos.withdrawn_at.is_(None)
        )

        if campus:
            query = query.join(
                User,
                Kudos.receiver_id == User.id
            ).filter(User.campus == campus)

        kudos_items = query.all()

        scores = defaultdict(float)
        givers = defaultdict(set)
        latest = {}

        pair_counts = defaultdict(int)

        for item in kudos_items:
            pair_counts[(item.giver_id, item.receiver_id)] += 1

        for item in kudos_items:
            receiver_id = item.receiver_id
            pair = (item.giver_id, receiver_id)

            scores[receiver_id] += (
                0.5 if pair_counts[pair] == 2 and
                sum(1 for k in kudos_items
                    if k.giver_id == item.giver_id
                    and k.receiver_id == receiver_id
                    and k.id < item.id) == 1
                else 1
            )

            givers[receiver_id].add(item.giver_id)

            if receiver_id not in latest or item.created_at > latest[receiver_id]:
                latest[receiver_id] = item.created_at

        user_ids = list(scores.keys())

        users = db.query(User).filter(
            User.id.in_(user_ids)
        ).all() if user_ids else []

        user_map = {user.id: user for user in users}

        result = []

        for user_id, score in scores.items():
            user = user_map.get(user_id)

            if user:
                result.append({
                    "user_id": user.id,
                    "name": user.name,
                    "campus": user.campus,
                    "score": score,
                    "distinct_givers": len(givers[user_id])
                })

        result.sort(
            key=lambda item: (
                -item["score"],
                -item["distinct_givers"],
                latest.get(item["user_id"])
            )
        )

        for index, item in enumerate(result, start=1):
            item["rank"] = index

        return {
            "week": week_key,
            "leaderboard": result
        }

    

