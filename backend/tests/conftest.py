"""测试公共夹具：每个测试用独立的临时 SQLite 库，互不污染、不碰开发库。"""

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.db.database import Base
from app.db.models import User


@pytest.fixture
def db():
    engine = create_engine(
        "sqlite://",  # 内存库
        connect_args={"check_same_thread": False},
    )
    Base.metadata.create_all(engine)
    session = sessionmaker(bind=engine)()
    try:
        yield session
    finally:
        session.close()
        engine.dispose()


@pytest.fixture
def user(db):
    u = User(username="tester", password_hash="x", role="user")
    db.add(u)
    db.commit()
    return u


@pytest.fixture
def other_user(db):
    u = User(username="other", password_hash="x", role="user")
    db.add(u)
    db.commit()
    return u
