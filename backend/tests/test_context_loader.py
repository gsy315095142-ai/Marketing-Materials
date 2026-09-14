"""AI 上下文注入测试：好友「常驻名单 + 点名展开」策略。"""

from datetime import date, time

from app.ai.context_loader import load_friends_context
from app.db.models import Friend
from app.friends.service import list_friends


def _seed(db, user):
    db.add_all(
        [
            Friend(
                user_id=user.id, name="李四",
                birth_date=date(1990, 6, 15), birth_time=time(8, 30),
                mbti="INFJ", note="同事",
            ),
            Friend(
                user_id=user.id, name="王小美",
                birth_date=date(2000, 12, 25), birth_time=None,
            ),
        ]
    )
    db.commit()
    return list_friends(db, user)


def test_no_friends(db, user):
    assert load_friends_context(db, user, "随便聊聊") == ""


def test_roster_always_present(db, user):
    _seed(db, user)
    ctx = load_friends_context(db, user, "我今天运势如何")
    assert "【用户好友名单】李四（同事）、王小美" in ctx
    # 未点名任何好友 → 不展开完整档案
    assert "【好友命理档案】" not in ctx
    assert "日主五行" not in ctx


def test_mentioned_friend_expanded(db, user):
    _seed(db, user)
    ctx = load_friends_context(db, user, "李四最近运势如何？我和他合得来吗")
    # 名单常驻
    assert "李四（同事）、王小美" in ctx
    # 只展开被点名的李四，王小美不展开
    assert "【好友命理档案】· 姓名：李四" in ctx
    assert "日主五行：辛金" in ctx  # 李四 1990-06-15 08:30 的日主
    assert "王小美" not in ctx.split("【好友命理档案】", 1)[1]


def test_multiple_mentions(db, user):
    _seed(db, user)
    ctx = load_friends_context(db, user, "对比一下李四和王小美")
    assert ctx.count("【好友命理档案】") == 2
    assert "辛金" in ctx and "丁火" in ctx
