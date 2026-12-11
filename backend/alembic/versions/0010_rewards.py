"""The Sabtou reward: a fixed thank-you offered by the owner, settled in hand

Decisions worth recording:

1. **The amount is stored, not recomputed.** `items.reward_dzd` and
   `claims.reward_dzd` snapshot the scale in `app/core/rewards.py` at the moment
   the promise is made, exactly as `payments.amount` snapshots a price. Changing
   the scale tomorrow must never change a promise someone already relied on.

2. **Only lost reports carry a reward.** The owner offers it; a finder has
   nothing to offer. A CHECK makes that structural rather than a service rule.

3. **Settlement lives on the claim.** The claim is the only row that joins the
   owner, the finder and the object. `returned_at` is the owner's word that the
   object came back; `reward_status` is the finder's word on the reward
   (`promised` at approval, then `paid` or `unpaid`). Sabtou never moves the
   money, so these are declarations, and an `unpaid` report is what flags an
   owner who did not keep their word.

Revision ID: 0010
Revises: 0009
Create Date: 2026-12-10
"""
from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0010"
down_revision: str | None = "0009"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

REWARD_STATUSES = ("promised", "paid", "unpaid")


def upgrade() -> None:
    op.add_column("items", sa.Column("reward_dzd", sa.Integer(), nullable=True))
    op.create_check_constraint(
        op.f("ck_items_reward_lost_only"),
        "items",
        "reward_dzd IS NULL OR (type = 'lost' AND reward_dzd > 0)",
    )

    op.add_column("claims", sa.Column("reward_dzd", sa.Integer(), nullable=True))
    op.add_column("claims", sa.Column("reward_status", sa.String(length=16), nullable=True))
    op.add_column(
        "claims", sa.Column("returned_at", sa.DateTime(timezone=True), nullable=True)
    )
    op.add_column(
        "claims", sa.Column("reward_settled_at", sa.DateTime(timezone=True), nullable=True)
    )
    op.create_check_constraint(
        op.f("ck_claims_reward_positive"),
        "claims",
        "reward_dzd IS NULL OR reward_dzd > 0",
    )
    op.create_check_constraint(
        op.f("ck_claims_reward_status"),
        "claims",
        "reward_status IS NULL OR reward_status IN ("
        + ", ".join(repr(v) for v in REWARD_STATUSES)
        + ")",
    )
    #  "Has this person left a finder unpaid before?" is asked on every claim
    #  review; unpaid rows are rare, so the partial index stays tiny.
    op.create_index(
        "ix_claims_reward_unpaid",
        "claims",
        ["item_id"],
        postgresql_where=sa.text("reward_status = 'unpaid'"),
    )


def downgrade() -> None:
    op.drop_index("ix_claims_reward_unpaid", table_name="claims")
    op.drop_constraint(op.f("ck_claims_reward_status"), "claims", type_="check")
    op.drop_constraint(op.f("ck_claims_reward_positive"), "claims", type_="check")
    op.drop_column("claims", "reward_settled_at")
    op.drop_column("claims", "returned_at")
    op.drop_column("claims", "reward_status")
    op.drop_column("claims", "reward_dzd")
    op.drop_constraint(op.f("ck_items_reward_lost_only"), "items", type_="check")
    op.drop_column("items", "reward_dzd")
