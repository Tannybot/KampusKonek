"""Index the supplied SNSU plan and preserve earlier layout records."""

import sqlalchemy as sa
from alembic import op

revision = "002"
down_revision = "001"

PLAN = "snsu-main-plan-v1"
# Snapshot the traced bounds so a later layout edit cannot change this migration.
FOOTPRINTS = [
    ("front-0", -46.5, 64, -38.75, 73.5),
    ("front-1", -38.75, 64, -31, 73.5),
    ("front-2", -31, 64, -23.5, 73.5),
    ("front-3", -23.5, 64, -15.75, 73.5),
    ("front-4", -15.75, 64, -7.5, 73.5),
    ("front-5", 7, 64, 14.75, 73.5),
    ("front-6", 14.75, 64, 22.25, 73.5),
    ("front-7", 22.25, 64, 30, 73.5),
    ("front-8", 30, 64, 37.5, 73.5),
    ("front-9", 37.5, 64, 45.25, 73.5),
    ("front-10", 45.25, 64, 50, 73.5),
    ("corner", -50.25, 66.5, -46.5, 73.5),
    ("student-west", -34, 53.25, -8.25, 61.75),
    ("student-east", 9.5, 53.25, 29, 61.75),
    ("central-cross", -3.5, 56.5, 3.75, 61.75),
    ("east-stair", 29.75, 52.75, 32, 61.75),
    ("paint", 32.25, 52.5, 39.75, 57.25),
    ("print", 32.25, 57.25, 41.25, 61.75),
    ("maintenance", 32.25, 39.25, 39.75, 52.5),
    ("east-0", 40, 33.5, 45, 38.25),
    ("east-1", 40, 38.25, 45.75, 43),
    ("east-2", 40, 43, 46.5, 47.75),
    ("east-3", 40, 47.75, 47.25, 52.5),
    ("east-4", 40, 52.5, 48, 57.25),
    ("east-5", 40, 57.25, 48.75, 62),
    ("east-store", 32.5, 32.75, 39.5, 38),
    ("parking-east", 37.5, 17.25, 43.75, 29.75),
    ("lab-1", -34, 43.25, -25, 50.75),
    ("lab-2", -25, 43.25, -16, 50.75),
    ("lab-3", -16, 43.25, -7, 50.75),
    ("lab-core", -7, 43.25, -3, 50.75),
    ("hrd", -3, 43.25, 1.25, 50.75),
    ("accounts", 1.25, 43.25, 9.75, 50.75),
    ("registrar", 9.75, 43.25, 29.75, 50.75),
    ("office", -47.5, 0.75, -35, 17.5),
    ("admin-core", -45.75, 17.5, -37.5, 23.75),
    ("finance", -45.75, 23.75, -37.5, 29),
    ("cashier", -45.75, 29, -37.5, 37),
    ("admin-small", -45.75, 37, -37.5, 41.75),
    ("guidance", -45.25, 41.75, -37.75, 45.5),
    ("supply", -45.25, 45.5, -37.75, 49),
    ("admin-south", -45.25, 49, -37.75, 59.5),
    ("south-core", -50.25, 53.25, -46, 61.25),
    ("west-bay", -29, 2.5, -23.25, 8.5),
    ("west-rooms", -29, 8.5, -24.25, 39.75),
    ("court-services", -23.25, 2.5, -7.5, 8.5),
    ("court-core", -0.5, 2.5, 4.5, 8.5),
    ("court-north", 4.5, 2.5, 27, 8.5),
    ("gate-office", 36, 2.75, 40, 8.75),
    ("utility", -22, 34, -17.75, 39.75),
    ("storage", -17.75, 34, -9, 39.75),
    ("stock", -9, 34, -0.75, 39.75),
    ("conference", -0.75, 34, 9.5, 39.75),
    ("canteen", -49.5, -16.75, -26.75, -3.5),
    ("hm", -26.75, -16.75, -18.5, -3.5),
    ("bsc", -18.5, -16.75, -14.25, -10.25),
    ("service-stair", -18.5, -10.25, -14.25, -3.5),
    ("library", -11.25, -40, 2.25, -3.5),
    ("library-core", 2.25, -17.5, 6.75, -3.5),
    ("clinic", 6.75, -17.5, 15, -3.5),
    ("clinic-side", 15, -17.5, 22.5, -3.5),
    ("testing", 22.5, -17.5, 29.5, -10.5),
    ("sac-core", 22.5, -10.5, 29.5, -3.5),
    ("sac", 29.5, -17.5, 39, -3.5),
    ("garage", 2.25, -29.25, 38.75, -17.5),
    ("garage-end", 38.75, -23.25, 39.25, -17.5),
    ("housekeeping", -47, -27, -36.25, -20.5),
    ("cott", -47, -20.5, -36.25, -16.75),
    ("west-core", -33.25, -26.5, -27, -19),
    ("electrical", -46.75, -65.75, -36.25, -30.75),
    ("faculty", -45.5, -72.75, -36.25, -65.75),
    ("farm", -33.25, -76, -14.25, -56),
    ("kitchen", -33.25, -54.5, -26.75, -44.5),
    ("kitchen-store", -33.25, -44.5, -26.75, -38.5),
    ("hot", -26.75, -54.5, -14.25, -38.5),
    ("cot21", -33.25, -38.5, -23.5, -31),
    ("cot22", -21.75, -38.5, -14.25, -31),
    ("auto", -11.25, -73.75, 27.25, -59),
    ("dd", 27.25, -72.75, 31, -59),
    ("auto-west", -11.25, -59, 0, -45.25),
    ("auto-store", -11.25, -45.25, -2.25, -40),
    ("auto-main", 0, -59, 24.5, -47.75),
    ("tools", -2.25, -47.75, 7, -40),
    ("auto-south", 7, -47.75, 24.5, -40),
    ("dd-tech", 24.5, -59, 33.75, -44.5),
    ("auto-east", 24.5, -44.5, 34.5, -40),
    ("drawing-core", 2.25, -40, 5.5, -31.5),
    ("drawing-1", 5.5, -40, 10.75, -31.5),
    ("drawing-2", 10.75, -40, 16, -31.5),
    ("drawing-3", 16, -40, 21.25, -31.5),
    ("drawing-4", 21.25, -40, 26.5, -31.5),
    ("drawing-5", 26.5, -40, 31.75, -31.5),
    ("drawing-6", 31.75, -40, 37, -31.5),
]


def upgrade():
    db = op.get_bind()
    if db.dialect.name != "postgresql":
        return
    db.execute(
        sa.text(
            "INSERT INTO campus_footprints (layout, stop, outline) "
            "VALUES (:layout, :stop, ST_MakeEnvelope(:l, :t, :r, :b, 0)) "
            "ON CONFLICT (layout, stop) DO NOTHING"
        ),
        [
            {"layout": PLAN, "stop": stop, "l": l, "t": t, "r": r, "b": b}
            for stop, l, t, r, b in FOOTPRINTS
        ],
    )


def downgrade():
    db = op.get_bind()
    if db.dialect.name == "postgresql":
        db.execute(
            sa.text("DELETE FROM campus_footprints WHERE layout = :layout"),
            {"layout": PLAN},
        )
