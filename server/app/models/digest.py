from sqlalchemy import Column, Integer, String, DateTime
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.sql import func

from app.database import Base


class WeeklyDigest(Base):
    __tablename__ = "weekly_digests"

    id = Column(Integer, primary_key=True, index=True)
    week_key = Column(String(8), nullable=False)
    campus_name = Column(String(100))
    total_kudos = Column(Integer, default=0, nullable=False)
    distinct_givers = Column(Integer, default=0, nullable=False)
    top_receivers = Column(JSONB, default=list, nullable=False)
    top_givers = Column(JSONB, default=list, nullable=False)
    tag_of_week = Column(String(50))
    generated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )