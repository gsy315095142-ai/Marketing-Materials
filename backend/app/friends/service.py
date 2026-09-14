from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.db.models import Friend, User
from app.fortune.calculator import fortune_fields
from app.friends.schemas import FriendCreateRequest, FriendResponse, FriendUpdateRequest


def _build_response(row: Friend) -> FriendResponse:
    return FriendResponse(
        id=row.id,
        name=row.name,
        birth_date=row.birth_date,
        mbti=row.mbti,
        note=row.note,
        **fortune_fields(row.birth_date, row.birth_time),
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
