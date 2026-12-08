import os

import psycopg
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(file), "..", "server", ".env"))

database_url = os.getenv("DATABASE_URL")

if not database_url:
    raise RuntimeError("DATABASE_URL missing in server/.env")

database_url = database_url.replace(
    "postgresql+psycopg://",
    "postgresql://"
)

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

with psycopg.connect(database_url) as connection:
    with connection.cursor() as cursor:

        for campus in campuses:
            cursor.execute(
                """
                INSERT INTO campuses (name)
                VALUES (%s)
                ON CONFLICT (name) DO NOTHING
                """,
                (campus,)
            )

        for tag in tags:
            cursor.execute(
                """
                INSERT INTO tags (name)
                VALUES (%s)
                ON CONFLICT (name) DO NOTHING
                """,
                (tag,)
            )

    connection.commit()

print("Campuses and tags inserted successfully.")
