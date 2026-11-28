"""Initial schema

Revision ID: e82bf97d1a7e
Revises: 
Create Date: 2026-11-28 12:44:03.584123

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'e82bf97d1a7e'
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    tables = inspector.get_table_names()
    if 'expenses' not in tables:
        return

    existing_columns = [col['name'] for col in inspector.get_columns('expenses')]
    existing_indexes = [idx['name'] for idx in inspector.get_indexes('expenses')]

    if bind.dialect.name == 'postgresql':
        if 'settlement_status' not in existing_columns:
            op.execute(sa.text("ALTER TABLE expenses ADD COLUMN IF NOT EXISTS settlement_status VARCHAR(30) DEFAULT 'unsettled' NOT NULL"))
        else:
            try:
                op.execute(sa.text("ALTER TABLE expenses ALTER COLUMN settlement_status SET DEFAULT 'unsettled'"))
            except Exception:
                pass

        # Idempotent index creation for PostgreSQL (prevents DuplicateTable relation already exists error)
        op.execute(sa.text("CREATE INDEX IF NOT EXISTS ix_expenses_settlement_status ON expenses (settlement_status)"))
    else:
        with op.batch_alter_table('expenses', schema=None) as batch_op:
            if 'settlement_status' in existing_columns:
                batch_op.alter_column('settlement_status',
                       existing_type=sa.VARCHAR(length=30),
                       nullable=False,
                       existing_server_default=sa.text("'unsettled'"))
            else:
                batch_op.add_column(sa.Column('settlement_status', sa.String(length=30), nullable=False, server_default=sa.text("'unsettled'")))

            if 'ix_expenses_settlement_status' not in existing_indexes:
                batch_op.create_index(batch_op.f('ix_expenses_settlement_status'), ['settlement_status'], unique=False)


def downgrade():
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    tables = inspector.get_table_names()
    if 'expenses' not in tables:
        return

    existing_indexes = [idx['name'] for idx in inspector.get_indexes('expenses')]
    if bind.dialect.name == 'postgresql':
        op.execute(sa.text("DROP INDEX IF EXISTS ix_expenses_settlement_status"))
    else:
        with op.batch_alter_table('expenses', schema=None) as batch_op:
            if 'ix_expenses_settlement_status' in existing_indexes:
                batch_op.drop_index(batch_op.f('ix_expenses_settlement_status'))
