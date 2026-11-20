"""add name to journal_entries

Revision ID: 39f0b5f5e919
Revises: 85b85b113403
Create Date: 2026-11-19 23:05:50.254842

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
import sqlmodel


# revision identifiers, used by Alembic.
revision: str = '39f0b5f5e919'
down_revision: Union[str, Sequence[str], None] = '85b85b113403'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # Temporary default so any existing rows get a value, then backfill with
    # place_id and drop the default so new rows must supply a name.
    op.add_column(
        "journal_entries",
        sa.Column("name", sa.String(length=120), nullable=False, server_default=""),
    )
    op.execute("UPDATE journal_entries SET name = place_id WHERE name = ''")
    op.alter_column("journal_entries", "name", server_default=None)


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column("journal_entries", "name")