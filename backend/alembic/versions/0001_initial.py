"""Initial tables for deposits and glossary terms

Revision ID: 0001_initial
Revises:
Create Date: 2026-12-02 18:36:00
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0001_initial"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "deposits",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("bank_name", sa.String(length=120), nullable=False),
        sa.Column("deposit_name", sa.String(length=180), nullable=False),
        sa.Column("rate_percent", sa.Float(), nullable=False),
        sa.Column("term_min_months", sa.Integer(), nullable=False),
        sa.Column("term_max_months", sa.Integer(), nullable=False),
        sa.Column("min_amount_rub", sa.Integer(), nullable=False),
        sa.Column("capitalization", sa.Boolean(), nullable=False),
        sa.Column("replenishment", sa.Boolean(), nullable=False),
        sa.Column("partial_withdrawal", sa.Boolean(), nullable=False),
        sa.Column("asv_insured", sa.Boolean(), nullable=False),
        sa.Column("highlight_tag", sa.String(length=64), nullable=True),
        sa.Column("conditions_note", sa.Text(), nullable=False),
        sa.Column("source_url", sa.String(length=512), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_deposits_id"), "deposits", ["id"], unique=False)

    op.create_table(
        "glossary_terms",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("slug", sa.String(length=100), nullable=False),
        sa.Column("term", sa.String(length=140), nullable=False),
        sa.Column("category", sa.String(length=60), nullable=False),
        sa.Column("short_definition", sa.Text(), nullable=False),
        sa.Column("example", sa.Text(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_glossary_terms_id"), "glossary_terms", ["id"], unique=False)
    op.create_index(op.f("ix_glossary_terms_slug"), "glossary_terms", ["slug"], unique=True)


def downgrade() -> None:
    op.drop_index(op.f("ix_glossary_terms_slug"), table_name="glossary_terms")
    op.drop_index(op.f("ix_glossary_terms_id"), table_name="glossary_terms")
    op.drop_table("glossary_terms")
    op.drop_index(op.f("ix_deposits_id"), table_name="deposits")
    op.drop_table("deposits")
