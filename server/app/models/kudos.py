
from sqlalchemy import (
    Column,
    Integer,
    String,
    Boolean,
    DateTime,
    ForeignKey,
    CheckConstraint,
    Table
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base


kudos_tags = Table(
    "kudos_tags",
    Base.metadata,
    Column(
        "kudos_id",
        Integer,
        ForeignKey("kudos.id", ondelete="CASCADE"),
        primary_key=True
    ),
    Column(
        "tag_id",
        Integer,
        ForeignKey("tags.id"),
        primary_key=True
    )
)


class Kudos(Base):
    __tablename__ = "kudos"

    id = Column(Integer, primary_key=True, index=True)

    giver_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False
    )

    receiver_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False
    )

    message = Column(String(280), nullable=False)

    week_key = Column(String(8), nullable=False)

    is_hidden = Column(
        Boolean,
        default=False,
        nullable=False
    )

    moderation_status = Column(
        String(30),
        default="active",
        nullable=False
    )

    hidden_at = Column(
        DateTime(timezone=True),
        nullable=True
    )

    edit_deadline = Column(
        DateTime(timezone=True),
        nullable=True
    )

    edited_at = Column(
        DateTime(timezone=True),
        nullable=True
    )

    withdrawn_at = Column(DateTime(timezone=True))

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    __table_args__ = (
        CheckConstraint(
            "giver_id <> receiver_id",
            name="chk_no_self_kudos"
        ),
        CheckConstraint(
            "char_length(message) BETWEEN 10 AND 280",
            name="chk_kudos_message_length"
        ),
    )

    giver = relationship(
        "User",
        foreign_keys=[giver_id]
    )

    receiver = relationship(
        "User",
        foreign_keys=[receiver_id]
    )

    tags = relationship(
        "Tag",
        secondary=kudos_tags
    )
