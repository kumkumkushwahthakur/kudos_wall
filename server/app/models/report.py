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
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False
    )

    reason = Column(String(500), nullable=False)

    status = Column(String(20), nullable=False, default="open")

    resolution = Column(String(500), nullable=True)

    resolved_by = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=True
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    __table_args__ = (
        UniqueConstraint(
            "kudos_id",
            "reporter_id",
            name="uq_report_kudos_reporter"
        ),
    )