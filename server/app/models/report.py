from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.sql import func

from app.database import Base


class Report(Base):
    __tablename__ = "reports"

    id = Column(Integer, primary_key=True, index=True)
    kudos_id = Column(
        Integer,
        ForeignKey("kudos.id", ondelete="CASCADE"),
        nullable=False
    )
    reporter_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False
    )
    reason = Column(String(500), nullable=False)
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    __table_args__ = (
        UniqueConstraint("kudos_id", "reporter_id"),
    )