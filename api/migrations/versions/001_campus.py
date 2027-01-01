"""Campus orientation content and local-coordinate footprint index."""

import json
from pathlib import Path

import sqlalchemy as sa
from alembic import op

revision = "001"
down_revision = None


def upgrade():
    op.create_table(
        "campus_content",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("revision", sa.Integer, nullable=False),
        sa.Column("data", sa.JSON, nullable=False),
    )
    if op.get_bind().dialect.name == "postgresql":
        op.execute("CREATE EXTENSION IF NOT EXISTS postgis")
        op.execute(
            "CREATE TABLE campus_footprints (layout text NOT NULL, stop text NOT NULL, "
            "outline geometry(Polygon,0) NOT NULL, PRIMARY KEY(layout, stop))"
        )
        op.execute(
            "CREATE INDEX campus_outline_idx ON campus_footprints USING gist(outline)"
        )
        source = Path(__file__).resolve().parents[3] / "packages/world/layout.json"
        layout = json.loads(source.read_text(encoding="utf8"))
        for building in layout["buildings"]:
            x, z, w, d = building["rect"]
            op.get_bind().execute(
                sa.text(
                    "INSERT INTO campus_footprints VALUES (:layout,:stop,ST_MakeEnvelope(:l,:t,:r,:b,0))"
                ),
                {
                    "layout": layout["id"],
                    "stop": building["id"],
                    "l": x - w / 2,
                    "t": z - d / 2,
                    "r": x + w / 2,
                    "b": z + d / 2,
                },
            )


def downgrade():
    if op.get_bind().dialect.name == "postgresql":
        op.drop_table("campus_footprints")
    op.drop_table("campus_content")
