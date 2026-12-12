"""Add comment column to Rating

Revision ID: a1b2c3d4e5f6
Revises: e11d4697ff52
Create Date: 2026-12-12 11:45:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a1b2c3d4e5f6'
down_revision: Union[str, Sequence[str], None] = 'bc65d7a7401a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    columns = [col["name"] for col in sa.inspect(op.get_bind()).get_columns("Rating")]
    if "comment" not in columns:
        op.add_column('Rating', sa.Column('comment', sa.Text(), nullable=True))


def downgrade() -> None:
    """Downgrade schema."""
    pass
