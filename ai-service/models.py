
from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    Text,
    DateTime,
    ForeignKey
)
from sqlalchemy.sql import func

from database import Base


# =====================================
# INTERVIEW HISTORY MODEL
# =====================================

class InterviewHistory(Base):
    __tablename__ = "interview_history"

    id = Column(Integer, primary_key=True, index=True)

    # Link interview history with logged-in user
    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=True
    )

    role = Column(String(100), nullable=False)

    total_questions = Column(Integer, default=0)

    answered_questions = Column(Integer, default=0)

    total_score = Column(Float, default=0)

    total_marks = Column(Float, default=0)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )


# =====================================
# USER MODEL
# =====================================

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)

    name = Column(String(100), nullable=False)

    email = Column(
        String(150),
        unique=True,
        index=True,
        nullable=False
    )

    hashed_password = Column(String(255), nullable=False)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )
