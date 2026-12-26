from sqlalchemy import Column, Integer, String, DateTime, Date
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.sql import func

from app.database import Base


class WeeklyDigest(Base):
    __tablename__ = "weekly_digests"

    id = Column(Integer, primary_key=True, index=True)

    week_key = Column(String(8), nullable=False)

    period_type = Column(
        String(20),
        nullable=False,
        default="weekly"
    )

    start_date = Column(Date, nullable=True)
    end_date = Column(Date, nullable=True)

    period_label = Column(String(100), nullable=True)

    campus_name = Column(String(100))

    total_kudos = Column(
        Integer,
        default=0,
        nullable=False
    )

    distinct_givers = Column(
        Integer,
        default=0,
        nullable=False
    )

    participating_members = Column(
        Integer,
        default=0,
        nullable=False
    )

    campus_winners = Column(
        JSONB,
        default=list,
        nullable=False
    )

    top_receivers = Column(
        JSONB,
        default=list,
        nullable=False
    )

    top_givers = Column(
        JSONB,
        default=list,
        nullable=False
    )

    tag_of_week = Column(String(50))

    generated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )