"""add_index_ratings_job_id

Revision ID: bc65d7a7401a
Revises: 894199af7268
Create Date: 2026-11-06 10:23:19.710497

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'bc65d7a7401a'
down_revision: Union[str, Sequence[str], None] = '894199af7268'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
