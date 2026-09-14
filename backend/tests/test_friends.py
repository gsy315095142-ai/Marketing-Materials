"""好友档案服务层测试：CRUD、命理字段组装、按用户隔离。"""

from datetime import date, time

import pytest
from fastapi import HTTPException

from app.friends.schemas import FriendCreateRequest, FriendUpdateRequest
from app.friends.service import (
    create_friend,
    delete_friend,
    list_friends,
    update_friend,
)


def _body(name="张三", **kw):
    return FriendCreateRequest(
        name=name,
        birth_date=kw.get("birth_date", date(1995, 3, 4)),
        birth_time=kw.get("birth_time", time(14, 30)),
        mbti=kw.get("mbti"),
        note=kw.get("note"),
    )


def test_create_friend_with_fortune(db, user):
    f = create_friend(db, user, _body(note="大学室友"))
    assert f.name == "张三"
    assert f.birth_time == "14:30"
    assert f.day_master == "甲木"
    assert f.lunar == "乙亥年 二月初四 未时"
    assert f.nayin == "山头火"
    assert f.note == "大学室友"


def test_update_friend(db, user):
    f = create_friend(db, user, _body())
    updated = update_friend(
        db,
        user,
        f.id,
        FriendUpdateRequest(
            name="张三",
            birth_date=date(2000, 12, 25),
            birth_time=None,
            mbti="ENTP",
            note="发小",
        ),
    )
    assert updated.birth_time is None
    assert updated.day_master == "丁火"
    assert updated.lunar == "庚辰年 冬月三十"
    assert updated.mbti == "ENTP"
    assert updated.note == "发小"


def test_user_isolation(db, user, other_user):
    f = create_friend(db, user, _body())
    assert list_friends(db, other_user) == []
    with pytest.raises(HTTPException) as e:
        update_friend(db, other_user, f.id, _body(name="抢注"))
    assert e.value.status_code == 404
    with pytest.raises(HTTPException) as e:
        delete_friend(db, other_user, f.id)
    assert e.value.status_code == 404
    # 原主人不受影响
    assert len(list_friends(db, user)) == 1


def test_delete_friend(db, user):
    f = create_friend(db, user, _body())
    delete_friend(db, user, f.id)
    assert list_friends(db, user) == []
    with pytest.raises(HTTPException) as e:
        delete_friend(db, user, f.id)
    assert e.value.status_code == 404


def test_note_stripped_to_none(db, user):
    f = create_friend(db, user, _body(note="   "))
    assert f.note is None
