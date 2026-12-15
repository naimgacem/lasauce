"""The guest's identity number on a hotel request.

A guest who asks a hotel for a forgotten object now gives the number of their
ID card or passport. The staff compare it with the identity the hotel recorded
at check-in before they approve. The number is erased as soon as the request is
approved, declined or expires, so Sabtou keeps no identity document (Law 18-07):
the column is nullable for that reason.

Revision ID: 0012
Revises: 0011
"""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0012"
down_revision: str | None = "0011"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "hotel_requests", sa.Column("guest_id_number", sa.String(length=32), nullable=True)
    )


def downgrade() -> None:
    op.drop_column("hotel_requests", "guest_id_number")
