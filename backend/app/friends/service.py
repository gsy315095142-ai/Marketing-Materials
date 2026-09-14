from datetime import time

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.db.models import Friend, User
from app.fortune.calculator import compute_fortune
from app.friends.schemas import FriendCreateRequest, FriendResponse, FriendUpdateRequest


def _time_to_str(value: time | None) -> str | None:
    if value is None:
        return None
    return value.strftime("%H:%M")


def _build_response(row: Friend) -> FriendResponse:
    fortune = compute_fortune(row.birth_date, row.birth_time)
    return FriendResponse(
        id=row.id,
        name=row.name,
        birth_date=row.birth_date,
        birth_time=_time_to_str(row.birth_time),
        mbti=row.mbti,
        note=row.note,
        lunar=fortune.lunar,
        zodiac_sign=fortune.zodiac_sign,
        chinese_zodiac=fortune.chinese_zodiac,
        five_element=fortune.five_element,
        nayin=fortune.nayin,
        day_master=fortune.day_master,
        birth_time_display=fortune.birth_time_display,
    )


def list_friends(db: Session, user: User) -> list[FriendResponse]:
    rows = (
        db.query(Friend)
        .filter(Friend.user_id == user.id)
        .order_by(Friend.created_at, Friend.id)
        .all()
    )
    return [_build_response(r) for r in rows]


def _get_owned(db: Session, user: User, friend_id: int) -> Friend:
    row = db.query(Friend).filter(Friend.id == friend_id, Friend.user_id == user.id).first()
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="好友不存在")
    return row


def create_friend(db: Session, user: User, body: FriendCreateRequest) -> FriendResponse:
    row = Friend(
        user_id=user.id,
        name=body.name.strip(),
        birth_date=body.birth_date,
        birth_time=body.birth_time,
        mbti=body.mbti,
        note=(body.note.strip() if body.note else None) or None,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return _build_response(row)


def update_friend(db: Session, user: User, friend_id: int, body: FriendUpdateRequest) -> FriendResponse:
    row = _get_owned(db, user, friend_id)
    row.name = body.name.strip()
    row.birth_date = body.birth_date
    row.birth_time = body.birth_time
    row.mbti = body.mbti
    row.note = (body.note.strip() if body.note else None) or None
    db.commit()
    db.refresh(row)
    return _build_response(row)


def delete_friend(db: Session, user: User, friend_id: int) -> None:
    row = _get_owned(db, user, friend_id)
    db.delete(row)
    db.commit()
