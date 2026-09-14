from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.auth.deps import get_current_user
from app.db.database import get_db
from app.db.models import User
from app.friends.schemas import FriendCreateRequest, FriendResponse, FriendUpdateRequest
from app.friends.service import create_friend, delete_friend, list_friends, update_friend

router = APIRouter(prefix="/friends", tags=["friends"])


@router.get("", response_model=list[FriendResponse])
def get_friends(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return list_friends(db, user)


@router.post("", response_model=FriendResponse)
def post_friend(
    body: FriendCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return create_friend(db, user, body)


@router.put("/{friend_id}", response_model=FriendResponse)
def put_friend(
    friend_id: int,
    body: FriendUpdateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return update_friend(db, user, friend_id, body)


@router.delete("/{friend_id}")
def remove_friend(
    friend_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    delete_friend(db, user, friend_id)
    return {"ok": True}
