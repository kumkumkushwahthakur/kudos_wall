
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text
from sqlalchemy.sql import func

from app.database import Base


class ModerationHistory(Base):
    __tablename__ = "moderation_history"

    id = Column(Integer, primary_key=True, index=True)

    report_id = Column(
        Integer,
        ForeignKey("reports.id", ondelete="SET NULL"),
        nullable=True
    )

    kudos_id = Column(
        Integer,
        ForeignKey("kudos.id", ondelete="CASCADE"),
        nullable=False
    )

    admin_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )

    action = Column(
        String(30),
        nullable=False
    )

    remarks = Column(
        Text,
        nullable=False
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )
