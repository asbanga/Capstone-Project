# Database Setup and Migrations

The backend uses **PostgreSQL** (in Docker), **SQLModel** for table definitions, and **Alembic** for migrations. Run every command below from the `backend/` folder unless noted.

Tables are defined in `app/models.py`. Migration files in `alembic/versions/` are what actually create or change tables in the database. `alembic upgrade head` only runs migration files; it never reads `models.py` directly.

---

## First-time setup (new teammate)

1. **Install prerequisites:** Docker Desktop and [uv](https://docs.astral.sh/uv/).

2. **Clone the repo and open the backend folder:**
   ```powershell
   cd backend
   ```

3. **Create your `.env` file.** The app reads only `.env`, never `.env.example`.
   ```powershell
   copy .env.example .env
   ```
   Open `.env` and fill in every value (for example `DATABASE_URL` and `SECRET_KEY`). Do not add quotes or trailing spaces. The user, password, and database name in `DATABASE_URL` must match what the database container uses in `docker-compose.yml`. Never commit `.env`.

4. **Install Python dependencies:**
   ```powershell
   uv sync
   ```

5. **Start Docker Desktop** and wait until it says the engine is running.

6. **Start the database container:**
   ```powershell
   docker compose up -d
   docker compose ps
   ```
   `db` should show as running. The first start downloads the Postgres image.

7. **Create the tables by applying all migrations:**
   ```powershell
   uv run alembic upgrade head
   ```
   You should see `Running upgrade ...` lines. If you see none, see Troubleshooting.

8. **Verify:**
   ```powershell
   uv run alembic current
   docker compose exec db psql -U <db_user> -d <db_name> -c "\dt"
   ```
   `alembic current` should show a revision ending in `(head)`. `\dt` should list `users`, `journal_entries`, and `alembic_version`.

---

## Day-to-day

| Task | Command |
| --- | --- |
| Start the database | `docker compose up -d` |
| Stop it (data is kept) | `docker compose stop` |
| Stop and remove the container (data is kept) | `docker compose down` |
| Open a SQL prompt | `docker compose exec db psql -U <db_user> -d <db_name>` |
| Leave the SQL prompt | `\q` |
| See logs | `docker compose logs db` |
|Check currently registered users 'docker compose exec db psql -U hotfood -d hotfood -c "SELECT id, email, display_name, created_at, left(password_hash, 30) AS hash_start FROM users;"'

After pulling new code, run `uv run alembic upgrade head` in case a teammate added a migration.

**Warning:** `docker compose down -v` deletes the database volume and all your data. Only use it when you want a completely fresh database, then run `uv run alembic upgrade head` again.

---

## Changing tables (adding or editing models)

1. **Pull first** so you start from the latest migrations:
   ```powershell
   git pull
   uv run alembic upgrade head
   ```

2. **Edit `app/models.py`.** Add or change a class with `table=True`, or change columns on an existing one. Make sure the model is imported where Alembic can see it (`alembic/env.py` imports `app.models` and uses `SQLModel.metadata`).

3. **Generate a migration** (the database container must be running):
   ```powershell
   uv run alembic revision --autogenerate -m "short description of the change"
   ```
   This can take 20 to 30 seconds. You should see lines like `Detected added table ...`.

4. **Review the new file** in `alembic/versions/`. Check that `upgrade()` does what you expect and is not just `pass`. If it uses `sqlmodel.sql.sqltypes.AutoString()` and the file has no `import sqlmodel`, add `import sqlmodel` at the top.

5. **Apply it:**
   ```powershell
   uv run alembic upgrade head
   ```

6. **Verify:**
   ```powershell
   uv run alembic current
   docker compose exec db psql -U <db_user> -d <db_name> -c "\d <table_name>"
   ```

7. **Commit `app/models.py` and the new migration file together**, then push. Teammates get the change by pulling and running `uv run alembic upgrade head`.

### Rules for the team

- **Change tables only through models and migrations.** Do not edit tables by hand in psql, because teammates won't get the change.
- **Never edit a migration after it has been pushed.** Add a new migration instead.
- **Pull before generating a migration.** If two people generate migrations from the same starting point, Alembic reports multiple heads (see Troubleshooting).
- **Tell the team when you push a migration.**
- **Never commit `.env`.** It holds secrets.

---

## Troubleshooting

**`Could not parse SQLAlchemy URL from given URL string`**
The app's `DATABASE_URL` is empty or malformed. Check that `.env` exists in `backend/` and contains `DATABASE_URL` (copying it from `.env.example` is the usual fix). To see what the app loads:
```powershell
uv run python -c "from app.config import settings; print(repr(settings.database_url.get_secret_value()))"
```
This prints the full URL, including the password, so run it only for your local database. If it prints `''`, the value is not being read. If the password contains `@`, `#`, `/`, or `%`, percent-encode it or use a simpler password for local development.

**A command hangs with no output**
The database container is probably not running or Docker Desktop is closed. Press Ctrl+C, start Docker Desktop, run `docker compose up -d`, and try again.

**`alembic upgrade head` prints no `Running upgrade` lines**
Either the database is already up to date, or there are no migration files. Check:
```powershell
uv run alembic current
uv run alembic history
dir alembic\versions
```
If `\dt` shows only `alembic_version`, a migration exists but has not been applied (run `upgrade head`), or the migration is empty because Alembic did not see the models. In that case confirm `app/models.py` contains the classes and `alembic/env.py` imports `app.models`.

**`Multiple head revisions are present`**
Two migrations branch from the same parent. Run `uv run alembic heads` to see both, then ask the team how to merge them (`uv run alembic merge heads -m "merge"` creates a merge migration).

**`NameError: name 'sqlmodel' is not defined` in a migration**
Add `import sqlmodel` to the top of that migration file.

**`connection refused` or authentication failed**
The container is not running, or the user, password, port, or database name in `.env` does not match `docker-compose.yml`.

**Insert fails with a `ck_users_email_lowercase` error**
Emails must be stored lowercase. The API lowercases them before inserting; if you insert by hand, lowercase the email first.

---

## Handy Alembic commands

```powershell
uv run alembic current                  # which revision the database is at
uv run alembic history                  # list all migrations
uv run alembic upgrade head             # apply all pending migrations
uv run alembic downgrade -1             # undo the last migration
uv run alembic heads                    # show latest revision(s)
```
