from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, engine
from app import models

from app.routes.auth import router as auth_router
from app.routes.kudos import router as kudos_router
from app.routes.tags import router as tags_router

from app.routes.reactions import router as reactions_router
from app.routes.reports import router as reports_router
from app.routes.notifications import router as notifications_router
from app.routes.users import router as users_router
from app.routes.leaderboard import router as leaderboard_router

from app.routes.campuses import router as campuses_router
from app.routes.roles import router as roles_router
from app.routes.admin import router as admin_router

from app.routes.digests import router as digests_router
from app.routes.reciprocity import router as reciprocity_router

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Kudos Wall API",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

app.include_router(auth_router)
app.include_router(kudos_router)
app.include_router(tags_router)
app.include_router(reactions_router)
app.include_router(reports_router)
app.include_router(notifications_router)
app.include_router(users_router)
app.include_router(leaderboard_router)
app.include_router(campuses_router)
app.include_router(roles_router)
app.include_router(admin_router)
app.include_router(digests_router)
app.include_router(reciprocity_router)


@app.get("/")
def home():
    return {"message": "Kudos Wall API is running"}


@app.get("/health")
def health():
    return {"status": "ok"}