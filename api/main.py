import json
import os
import secrets
from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, ConfigDict, Field, HttpUrl, model_validator
from sqlalchemy import JSON, Integer, create_engine, select, update
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column

from .navigation import DATA, LAYOUT, find_route

url = os.getenv("DATABASE_URL", "sqlite:///kampuskonek.db")
if url.startswith(("postgres://", "postgresql://")):
    url = "postgresql+psycopg://" + url.split("://", 1)[1]
engine = create_engine(url, pool_pre_ping=True)


class Base(DeclarativeBase):
    pass


CONTENT_ID = LAYOUT["contentId"]
ARTICLES = json.loads((DATA / "handbook.json").read_text(encoding="utf8"))
ARTICLE_IDS = {a["id"] for a in ARTICLES}


class Campus(Base):
    __tablename__ = "campus_content"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    revision: Mapped[int]
    data: Mapped[dict] = mapped_column(JSON)


def has_content(db: Session) -> bool:
    return db.scalar(select(Campus.id).where(Campus.id == CONTENT_ID)) is not None


class Model(BaseModel):
    model_config = ConfigDict(
        extra="forbid", str_strip_whitespace=True, allow_inf_nan=False
    )


Label = Annotated[str, Field(min_length=1, max_length=48)]
Body = Annotated[str, Field(min_length=1, max_length=1200)]


class Place(Model):
    id: Label
    name: Label
    category: Label
    description: Body
    detail: Body
    url: HttpUrl | None = None

    @model_validator(mode="after")
    def validate_source(self):
        if self.url and (
            self.url.scheme != "https"
            or self.url.host not in {"snsu.edu.ph", "heida.ched.gov.ph"}
        ):
            raise ValueError("Only SNSU and CHED source links are supported")
        return self


class Mission(Model):
    id: Label
    name: Label
    badge: Label
    steps: list[Label] = Field(min_length=1, max_length=len(LAYOUT["targets"]))


class Content(Model):
    revision: int = Field(ge=1)
    places: list[Place]
    articles: list[Place]
    missions: list[Mission] = Field(min_length=1, max_length=32)

    @model_validator(mode="after")
    def check_references(self):
        keys = set(LAYOUT["targets"])
        if len(self.places) != len(keys) or {p.id for p in self.places} != keys:
            raise ValueError("Each map stop must have exactly one listing")
        if (
            len(self.articles) != len(ARTICLE_IDS)
            or {a.id for a in self.articles} != ARTICLE_IDS
        ):
            raise ValueError("Each student guide topic must appear once")
        mission_ids = {m.id for m in self.missions}
        if len(mission_ids) != len(self.missions) or mission_ids & (keys | ARTICLE_IDS):
            raise ValueError("Duplicate mission ID")
        for mission in self.missions:
            if (
                len(mission.steps) != len(set(mission.steps))
                or not set(mission.steps) <= keys
            ):
                raise ValueError("Mission stops must be unique map IDs")
        return self


class Route(Model):
    origin: tuple[float, float]
    destination: Label


@asynccontextmanager
async def lifespan(app: FastAPI):
    if engine.dialect.name == "sqlite":
        Base.metadata.create_all(engine)
    with Session(engine) as db:
        if not has_content(db):
            seed = Content(
                revision=1,
                articles=ARTICLES,
                **json.loads((DATA / "content.json").read_text(encoding="utf8")),
            )
            db.add(
                Campus(
                    id=CONTENT_ID,
                    revision=1,
                    data=seed.model_dump(
                        mode="json", exclude={"revision"}, exclude_none=True
                    ),
                )
            )
            db.commit()
    try:
        yield
    finally:
        engine.dispose()


app = FastAPI(title="KampusKonek", lifespan=lifespan)
auth = HTTPBearer(auto_error=False)


def require_admin(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(auth)],
):
    key = os.getenv("KAMPUS_ADMIN_TOKEN")
    if not key:
        raise HTTPException(503, "Set KAMPUS_ADMIN_TOKEN on the API to enable editing")
    if not credentials or not secrets.compare_digest(
        credentials.credentials.encode(), key.encode()
    ):
        raise HTTPException(401, "Invalid access token")


@app.get("/health")
def health():
    with Session(engine) as db:
        return {"ready": has_content(db), "layout": LAYOUT["id"]}


@app.get("/content", response_model=Content, response_model_exclude_none=True)
def content():
    with Session(engine) as db:
        record = db.get(Campus, CONTENT_ID)
        if record is None:
            raise HTTPException(503, "Campus content unavailable")
        # Layouts published before articles were editable use the bundled guide.
        return {"revision": record.revision, "articles": ARTICLES, **record.data}


@app.get("/admin", dependencies=[Depends(require_admin)])
def admin():
    return content()


@app.put("/content", dependencies=[Depends(require_admin)])
def publish(data: Content):
    payload = data.model_dump(mode="json", exclude={"revision"}, exclude_none=True)
    with Session(engine) as db, db.begin():
        saved = db.execute(
            update(Campus)
            .where(Campus.id == CONTENT_ID, Campus.revision == data.revision)
            .values(data=payload, revision=data.revision + 1)
        )
        if saved.rowcount != 1:
            raise HTTPException(
                409, "Another editor saved changes. Reload before editing again."
            )
    return {"revision": data.revision + 1, **payload}


@app.post("/route")
def route(request: Route):
    if request.destination not in LAYOUT["targets"]:
        raise HTTPException(404, "Unknown destination")
    try:
        path = find_route(request.origin, request.destination)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc
    return {"layout": LAYOUT["id"], "path": path}
