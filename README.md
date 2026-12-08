# Kudos Wall Database

Database: PostgreSQL

Database name: kudos_wall_db

## Setup

1. Create a PostgreSQL database named kudos_wall_db.
2. Configure DATABASE_URL in server/.env.
3. Run schema.sql using pgAdmin or psql.
4. Run the seed script.

## Run Seed

From the project root:

```powershell
python database/seed.py