
from collections import Counter
from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

from sqlalchemy.orm import Session, aliased

from app.models.user import User
from app.models.kudos import Kudos
from app.models.digest import WeeklyDigest
from app.services.kudos_service import get_week_details


IST = ZoneInfo("Asia/Kolkata")
UTC = ZoneInfo("UTC")


def resolve_period(period_type, start_date=None, end_date=None):
    today = datetime.now(IST).date()

    if period_type == "weekly":
        monday = today - timedelta(days=today.weekday())
        start_date = monday
        end_date = monday + timedelta(days=6)
        _, _, week_key = get_week_details()
        period_label = (
            f"Weekly: {start_date.strftime('%d %b %Y')} - "
            f"{end_date.strftime('%d %b %Y')}"
        )

    elif period_type == "monthly":
        start_date = today.replace(day=1)

        if today.month == 12:
            next_month = date(today.year + 1, 1, 1)
        else:
            next_month = date(today.year, today.month + 1, 1)

        end_date = next_month - timedelta(days=1)
        week_key = f"M{start_date.strftime('%y%m%d')}"
        period_label = start_date.strftime("%B %Y")

    elif period_type == "yearly":
        start_date = date(today.year, 1, 1)
        end_date = date(today.year, 12, 31)
        week_key = f"Y{start_date.strftime('%y%m%d')}"
        period_label = str(today.year)

    elif period_type == "custom":
        if not start_date or not end_date:
            raise ValueError("Start date and end date are required.")

        if end_date < start_date:
            raise ValueError("End date cannot be before start date.")

        week_key = f"C{start_date.strftime('%y%m%d')}"
        period_label = (
            f"Custom: {start_date.strftime('%d %b %Y')} - "
            f"{end_date.strftime('%d %b %Y')}"
        )

    else:
        raise ValueError("Invalid digest period type.")

    return start_date, end_date, week_key, period_label


def generate_digest(
    db: Session,
    campus_name=None,
    period_type="weekly",
    start_date=None,
    end_date=None
):
    start_date, end_date, week_key, period_label = resolve_period(
        period_type,
        start_date,
        end_date
    )

    local_start = datetime.combine(
        start_date,
        time.min,
        tzinfo=IST
    )

    local_end = datetime.combine(
        end_date + timedelta(days=1),
        time.min,
        tzinfo=IST
    )

    start_utc = local_start.astimezone(UTC)
    end_utc = local_end.astimezone(UTC)

    giver = aliased(User)
    receiver = aliased(User)

    query = (
        db.query(Kudos, giver, receiver)
        .join(giver, Kudos.giver_id == giver.id)
        .join(receiver, Kudos.receiver_id == receiver.id)
        .filter(
            Kudos.created_at >= start_utc,
            Kudos.created_at < end_utc,
            Kudos.is_hidden.is_(False),
            Kudos.withdrawn_at.is_(None),
            giver.is_active.is_(True),
            receiver.is_active.is_(True)
        )
    )

    if campus_name is not None:
        query = query.filter(receiver.campus == campus_name)

    records = query.all()

    receiver_counts = Counter()
    giver_counts = Counter()
    campus_counts = Counter()
    tag_counts = Counter()

    participating_members = set()
    distinct_givers = set()

    total_kudos = 0

    for kudos, giver_user, receiver_user in records:
        total_kudos += 1
        distinct_givers.add(giver_user.id)

        if receiver_user.role == "member":
            receiver_counts[receiver_user.id] += 1
            participating_members.add(receiver_user.id)

            if receiver_user.campus:
                campus_counts[receiver_user.campus] += 1

        if giver_user.role == "member":
            giver_counts[giver_user.id] += 1
            participating_members.add(giver_user.id)

        for tag in kudos.tags:
            tag_counts[tag.name] += 1

    users_query = db.query(User).filter(
        User.is_active.is_(True),
        User.role == "member"
    )

    if campus_name is not None:
        users_query = users_query.filter(User.campus == campus_name)

    users = users_query.all()

    users_by_id = {
        user.id: user
        for user in users
    }

    def get_top_users(counts):
        winners = []

        for user_id, count in counts.most_common(3):
            user = users_by_id.get(user_id)

            if user:
                winners.append({
                    "user_id": user.id,
                    "name": user.name,
                    "campus": user.campus,
                    "count": count
                })

        return winners

    top_receivers = get_top_users(receiver_counts)
    top_givers = get_top_users(giver_counts)

    campus_winners = []

    if campus_name is None:
        campus_winners = [
            {
                "campus": name,
                "count": count
            }
            for name, count in campus_counts.most_common(3)
        ]

    tag_of_week = (
        tag_counts.most_common(1)[0][0]
        if tag_counts else None
    )

    existing_query = db.query(WeeklyDigest).filter(
        WeeklyDigest.period_type == period_type,
        WeeklyDigest.start_date == start_date,
        WeeklyDigest.end_date == end_date
    )

    if campus_name is None:
        existing_query = existing_query.filter(
            WeeklyDigest.campus_name.is_(None)
        )
    else:
        existing_query = existing_query.filter(
            WeeklyDigest.campus_name == campus_name
        )

    existing = existing_query.first()

    # Backwards compatibility for older weekly digests
    if not existing and period_type == "weekly":
        legacy_query = db.query(WeeklyDigest).filter(
            WeeklyDigest.week_key == week_key,
            WeeklyDigest.period_type == "weekly",
            WeeklyDigest.start_date.is_(None)
        )

        if campus_name is None:
            legacy_query = legacy_query.filter(
                WeeklyDigest.campus_name.is_(None)
            )
        else:
            legacy_query = legacy_query.filter(
                WeeklyDigest.campus_name == campus_name
            )

        existing = legacy_query.first()

    new_values = {
        "total_kudos": total_kudos,
        "distinct_givers": len(distinct_givers),
        "participating_members": len(participating_members),
        "campus_winners": campus_winners,
        "top_receivers": top_receivers,
        "top_givers": top_givers,
        "tag_of_week": tag_of_week
    }

    try:
        if existing:
            old_values = {
                "total_kudos": existing.total_kudos,
                "distinct_givers": existing.distinct_givers,
                "participating_members": existing.participating_members,
                "campus_winners": existing.campus_winners or [],
                "top_receivers": existing.top_receivers or [],
                "top_givers": existing.top_givers or [],
                "tag_of_week": existing.tag_of_week
            }

            if old_values == new_values:
                return existing, "already_up_to_date"

            for field, value in new_values.items():
                setattr(existing, field, value)

            existing.period_type = period_type
            existing.start_date = start_date
            existing.end_date = end_date
            existing.period_label = period_label
            existing.week_key = week_key

            db.commit()
            db.refresh(existing)

            return existing, "updated"

        digest = WeeklyDigest(
            week_key=week_key,
            period_type=period_type,
            start_date=start_date,
            end_date=end_date,
            period_label=period_label,
            campus_name=campus_name,
            **new_values
        )

        db.add(digest)
        db.commit()
        db.refresh(digest)

        return digest, "created"

    except Exception:
        db.rollback()
        raise
