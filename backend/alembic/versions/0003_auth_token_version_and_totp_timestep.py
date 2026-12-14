"""Add user token_version and user_two_factor last_used_timestep

Revision ID: 0003_auth_token_version_and_totp_timestep
Revises: 0002_users_cabinet_2fa_learning
Create Date: 2026-12-14 20:42:00
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0003_token_ver_totp_step"
down_revision: str | None = "0002_users_cabinet_2fa_learning"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column("token_version", sa.Integer(), server_default="1", nullable=False),
    )
    op.add_column(
        "user_two_factor",
        sa.Column("last_used_timestep", sa.BigInteger(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("user_two_factor", "last_used_timestep")
    op.drop_column("users", "token_version")
