# Database tables (SQLModel classes with table=True). Alembic reads them from here.
# User and JournalEntry come with the auth and journal work; see docs/plans/05-backend.md.
from sqlmodel import SQLModel  # noqa: F401
from datetime import datetime, timezone
from uuid import uuid4 #found this library that should make creating id's easy, and claims to have near 0 chance of collision 
from sqlalchemy import CheckConstraint, DateTime, UniqueConstraint
from sqlmodel import Field, SQLModel


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def new_user_id() -> str: # BE-T-11, this one is u for user_id's.
    return f"u_{uuid4().hex}"


def new_entry_id() -> str: # BE-T-11, this one is j for journal_entry_id's.
    return f"j_{uuid4().hex}"


class User(SQLModel, table=True): #should satisfy BE-T-08, using the naming convention given in the  doc


    __tablename__ = "users"
    __table_args__ = (
        # This checks to make sure the emails are lowercase. Emails are stored lowercase because of what the API contract asked for. The actual logic of registration will put emails to lowercase but this is precautionary for table protection
        CheckConstraint("email = lower(email)", name="ck_users_email_lowercase"),
    )

    id: str = Field(default_factory=new_user_id, primary_key=True, max_length=40) #the factory here generates a new user id. decided it would be the primary key because an email can change, but user id should never. Maybe we eventually impliment changing emails tied to an account but does not hurt to prepare here
    email: str = Field(unique=True, index=True, max_length=255) #index should make log in faster
    password_hash: str = Field(max_length=255)  # argon2 hash only, never the password. from what i understand of argon2, 255 here is plenty but can hopefully change if needed
    display_name: str = Field(max_length=100)
    created_at: datetime = Field(
        default_factory=utcnow, sa_type=DateTime(timezone=True)
    )


class JournalEntry(SQLModel, table=True):     #BE-T-09. Trying to go ahead and knock this out but assuming will probably need to change this as we go since this needs api interaction compared to user registration which does not

    __tablename__ = "journal_entries"
    __table_args__ = (
        UniqueConstraint("user_id", "place_id", name="uq_journal_entries_user_place"),
        CheckConstraint(
            "status IN ('want_to_try', 'tried')", name="ck_journal_entries_status"
        ),
    )

    id: str = Field(default_factory=new_entry_id, primary_key=True, max_length=40) #creates a journal entry id, primary key because this is the unique identifier for a journal entry. The user_id and place_id are unique together but not individually so they cannot be the primary key
    user_id: str = Field(foreign_key="users.id", index=True, max_length=40)
    place_id: str = Field(max_length=255) #we should be able to get this from the google api from what the api contract says

    name: str = Field(max_length=120)#added for editing journal names

    status: str = Field(default="want_to_try", max_length=20)  # want_to_try | tried
    notes: str | None = Field(default=None)
    created_at: datetime = Field(
        default_factory=utcnow, sa_type=DateTime(timezone=True)
    )
    updated_at: datetime = Field(
        default_factory=utcnow,
        sa_type=DateTime(timezone=True),
        sa_column_kwargs={"onupdate": utcnow},
    )
