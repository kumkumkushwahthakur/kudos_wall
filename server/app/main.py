
import os
import asyncio

from datetime import datetime, timezone

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import inspect, text

from app.database import Base, engine, SessionLocal
from app import models

from app.models.user import User
from app.models.campus import Campus
from app.models.tag import Tag
from app.models.digest import WeeklyDigest
from app.models.kudos import Kudos
from app.models.report import Report
from app.models.notification import Notification

from app.security import hash_password

from app.routes.auth import router as auth_router
from app.routes.kudos import router as kudos_router
from app.routes.tags import router as tags_router
from app.routes.reactions import router as reactions_router
from app.routes.reports import router as reports_router
from app.routes.notifications import router as notifications_router
from app.routes.users import router as users_router
from app.routes.leaderboard import router as leaderboard_router
from app.routes.roles import router as roles_router
from app.routes.admin import router as admin_router
from app.routes.campuses import router as campuses_router
from app.routes.digests import router as digests_router


app = FastAPI(title="Kudos Wall API")

deletion_task = None


# ==========================================
# CORS CONFIGURATION
# ==========================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:5175",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
        "http://127.0.0.1:5175",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==========================================
# DATABASE TABLES AND SCHEMA
# ==========================================

def update_database_schema():

    Base.metadata.create_all(bind=engine)

    inspector = inspect(engine)
    table_names = inspector.get_table_names()

    with engine.begin() as connection:

        # ======================================
        # KUDOS TABLE UPDATES
        # ======================================

        if "kudos" in table_names:

            kudos_columns = {
                column["name"]
                for column in inspector.get_columns("kudos")
            }

            if "moderation_status" not in kudos_columns:
                connection.execute(text("""
                    ALTER TABLE kudos
                    ADD COLUMN moderation_status VARCHAR(30)
                    NOT NULL DEFAULT 'active'
                """))

            if "hidden_at" not in kudos_columns:
                connection.execute(text("""
                    ALTER TABLE kudos
                    ADD COLUMN hidden_at TIMESTAMPTZ
                """))

            if "edit_deadline" not in kudos_columns:
                connection.execute(text("""
                    ALTER TABLE kudos
                    ADD COLUMN edit_deadline TIMESTAMPTZ
                """))

            if "edited_at" not in kudos_columns:
                connection.execute(text("""
                    ALTER TABLE kudos
                    ADD COLUMN edited_at TIMESTAMPTZ
                """))

        # ======================================
        # REPORTS TABLE UPDATES
        # ======================================

        if "reports" in table_names:

            report_columns = {
                column["name"]
                for column in inspector.get_columns("reports")
            }

            if "status" not in report_columns:
                connection.execute(text("""
                    ALTER TABLE reports
                    ADD COLUMN status VARCHAR(20)
                    NOT NULL DEFAULT 'open'
                """))

            if "resolution" not in report_columns:
                connection.execute(text("""
                    ALTER TABLE reports
                    ADD COLUMN resolution VARCHAR(500)
                """))
            else:
                connection.execute(text("""
                    ALTER TABLE reports
                    ALTER COLUMN resolution TYPE VARCHAR(500)
                """))

            if "resolved_by" not in report_columns:
                connection.execute(text("""
                    ALTER TABLE reports
                    ADD COLUMN resolved_by INTEGER
                """))

        # ======================================
        # WEEKLY DIGESTS TABLE UPDATES
        # ======================================

        if "weekly_digests" in table_names:

            digest_columns = {
                column["name"]
                for column in inspector.get_columns("weekly_digests")
            }

            if "participating_members" not in digest_columns:
                connection.execute(text("""
                    ALTER TABLE weekly_digests
                    ADD COLUMN participating_members INTEGER
                    NOT NULL DEFAULT 0
                """))

            if "campus_winners" not in digest_columns:
                connection.execute(text("""
                    ALTER TABLE weekly_digests
                    ADD COLUMN campus_winners JSONB
                    NOT NULL DEFAULT '[]'::jsonb
                """))

            if "period_type" not in digest_columns:
                connection.execute(text("""
                    ALTER TABLE weekly_digests
                    ADD COLUMN period_type VARCHAR(20)
                    NOT NULL DEFAULT 'weekly'
                """))

            if "start_date" not in digest_columns:
                connection.execute(text("""
                    ALTER TABLE weekly_digests
                    ADD COLUMN start_date DATE
                """))

            if "end_date" not in digest_columns:
                connection.execute(text("""
                    ALTER TABLE weekly_digests
                    ADD COLUMN end_date DATE
                """))

            if "period_label" not in digest_columns:
                connection.execute(text("""
                    ALTER TABLE weekly_digests
                    ADD COLUMN period_label VARCHAR(100)
                """))

    print("Database tables and schema checked successfully.")


# ==========================================
# SEED CAMPUSES, TAGS AND INITIAL ADMIN
# ==========================================

def seed_initial_data():

    campuses = [
        "Sarjapur",
        "Pune",
        "Dantewada",
        "Jashpur",
        "Raipur",
        "Kishanganj",
        "Himachal Pradesh"
    ]

    tags = [
        "Teamwork",
        "Leadership",
        "Innovation",
        "Ownership",
        "Helping Others",
        "Problem Solving",
        "Creativity",
        "Communication",
        "Dedication",
        "Learning"
    ]

    db = SessionLocal()

    try:

        for campus_name in campuses:

            existing_campus = db.query(Campus).filter(
                Campus.name == campus_name
            ).first()

            if not existing_campus:
                db.add(
                    Campus(
                        name=campus_name,
                        is_active=True
                    )
                )

        for tag_name in tags:

            existing_tag = db.query(Tag).filter(
                Tag.name == tag_name
            ).first()

            if not existing_tag:
                db.add(
                    Tag(
                        name=tag_name,
                        is_active=True
                    )
                )

        db.commit()

        print("Campuses and tags seeded successfully.")

        admin_email = os.getenv(
            "INITIAL_ADMIN_EMAIL", ""
        ).strip().lower()

        admin_password = os.getenv(
            "INITIAL_ADMIN_PASSWORD", ""
        )

        if not admin_email or not admin_password:
            print(
                "Initial admin skipped. Configure "
                "INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD "
                "in server/.env"
            )
            return

        admin_name = os.getenv(
            "INITIAL_ADMIN_NAME",
            "Organization Admin"
        ).strip()

        admin_campus = os.getenv(
            "INITIAL_ADMIN_CAMPUS",
            "Sarjapur"
        ).strip()

        existing_admin = db.query(User).filter(
            User.email == admin_email
        ).first()

        if existing_admin:
            print("Initial admin account already exists.")
            return

        admin = User(
            name=admin_name,
            email=admin_email,
            campus=admin_campus,
            password_hash=hash_password(admin_password),
            role="org_admin",
            is_active=True
        )

        db.add(admin)
        db.commit()

        print("Initial Organization Admin created successfully.")

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


# ==========================================
# AUTOMATIC 24-HOUR KUDOS DELETION
# ==========================================

async def auto_delete_expired_kudos():

    while True:

        await asyncio.sleep(60)

        db = SessionLocal()

        try:

            now = datetime.now(timezone.utc)

            expired_kudos = db.query(Kudos).filter(
                Kudos.moderation_status == "edit_required",
                Kudos.is_hidden.is_(True),
                Kudos.edit_deadline.isnot(None),
                Kudos.edit_deadline <= now
            ).all()

            for kudos in expired_kudos:

                recipient_ids = {
                    kudos.giver_id,
                    kudos.receiver_id
                }

                for user_id in recipient_ids:

                    db.add(
                        Notification(
                            user_id=user_id,
                            kudos_id=None,
                            notification_type="kudos_deleted",
                            message=(
                                "This Kudos was permanently deleted "
                                "because it was not edited within 24 hours."
                            )
                        )
                    )

                db.query(Report).filter(
                    Report.kudos_id == kudos.id
                ).delete(synchronize_session=False)

                db.delete(kudos)

            if expired_kudos:
                db.commit()
                print(
                    f"{len(expired_kudos)} expired Kudos permanently deleted."
                )

        except Exception as error:

            db.rollback()
            print(
                "Automatic Kudos deletion error:",
                error
            )

        finally:
            db.close()


# ==========================================
# APPLICATION STARTUP
# ==========================================

@app.on_event("startup")
async def startup_event():

    global deletion_task

    update_database_schema()

    seed_initial_data()

    deletion_task = asyncio.create_task(
        auto_delete_expired_kudos()
    )

    print("Kudos Wall API started successfully.")
    print("24-hour automatic deletion scheduler started.")


# ==========================================
# APPLICATION SHUTDOWN
# ==========================================

@app.on_event("shutdown")
async def shutdown_event():

    global deletion_task

    if deletion_task:

        deletion_task.cancel()

        try:
            await deletion_task
        except asyncio.CancelledError:
            pass

    print("Kudos Wall API stopped.")


# ==========================================
# ROUTERS
# ==========================================

app.include_router(auth_router)
app.include_router(kudos_router)
app.include_router(tags_router)
app.include_router(reactions_router)
app.include_router(reports_router)
app.include_router(notifications_router)
app.include_router(users_router)
app.include_router(leaderboard_router)
app.include_router(roles_router)
app.include_router(admin_router)
app.include_router(campuses_router)
app.include_router(digests_router)


# ==========================================
# HEALTH CHECK
# ==========================================

@app.get("/")
def root():

    return {
        "message": "Kudos Wall API is running"
    }


@app.get("/health")
def health_check():

    return {
        "status": "healthy"
    }
