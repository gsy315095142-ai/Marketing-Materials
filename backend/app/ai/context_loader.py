"""加载 AI 测算所需的上下文，通过 records / profile 模块接口获取数据。"""

from datetime import date

from sqlalchemy.orm import Session

from app.db.models import User
from app.fortune.calculator import format_lunar
from app.friends.service import list_friends
from app.profile.service import get_profile
from app.records.service import list_day_records


def load_today_context() -> str:
    """当前日期上下文：让 AI 知道「今天」是哪天（日期换算、工具调用都依赖它）。"""
    today = date.today()
    return f"【当前日期】今天是 {today.isoformat()}（农历 {format_lunar(today, None)}）"


def load_day_records_context(db: Session, user: User, linked_date: date | None) -> str:
    if linked_date is None:
        return ""
    items = list_day_records(db, user, linked_date)
    if not items:
        return f"【{linked_date.isoformat()}】当日无记录。"
    lines = [f"- {item.content}" for item in items]
    return f"【{linked_date.isoformat()} 的每日记录】\n" + "\n".join(lines)


def load_profile_context(db: Session, user: User) -> str:
    """用户个人命理档案，每次对话默认注入；日主五行为八字本命核心。"""
    profile = get_profile(db, user)
    if profile.birth_date is None:
        return ""
    lines = [
        f"姓名：{profile.display_name}",
        f"公历生日：{profile.birth_date.isoformat()}"
        + (f" {profile.birth_time}" if profile.birth_time else "（出生时间未填）"),
        f"农历：{profile.lunar}",
        f"星座：{profile.zodiac_sign}",
        f"生肖：{profile.chinese_zodiac}",
        f"天干五行（年柱）：{profile.five_element}",
        f"纳音五行（年命）：{profile.nayin}",
        f"日主五行（八字本命核心，分析时以此为主要依据）：{profile.day_master}",
    ]
    if profile.mbti:
        lines.append(f"MBTI：{profile.mbti}")
    return "【用户个人信息】\n" + "\n".join(lines)


def load_friends_context(db: Session, user: User, message: str = "") -> str:
    """好友档案上下文：常驻只注入「姓名+备注」名单，用户消息中点名的好友才展开完整命理档案。

    每位好友完整档案约百 token，全部常驻注入会随好友数线性放大每条消息的成本，
    且多数对话并未提及好友；按需展开后名单保证 AI 知道有哪些好友可问。
    """
    friends = list_friends(db, user)
    if not friends:
        return ""

    roster = "、".join(f.name + (f"（{f.note}）" if f.note else "") for f in friends)
    lines = [
        f"【用户好友名单】{roster}",
        "（名单中每位好友的完整命理档案（农历/星座/生肖/三种五行等）仅在用户消息提及该好友时随消息提供；"
        "若用户想了解某位好友但消息中没有其档案，请用户直接点名该好友姓名即可）",
    ]

    for f in friends:
        if not message or f.name not in message:
            continue
        parts = [
            f"姓名：{f.name}",
            f"公历生日：{f.birth_date.isoformat()}"
            + (f" {f.birth_time}" if f.birth_time else "（出生时间未填）"),
            f"农历：{f.lunar}",
            f"星座：{f.zodiac_sign}",
            f"生肖：{f.chinese_zodiac}",
            f"天干五行：{f.five_element}",
            f"纳音五行：{f.nayin}",
            f"日主五行：{f.day_master}",
        ]
        if f.mbti:
            parts.append(f"MBTI：{f.mbti}")
        if f.note:
            parts.append(f"备注：{f.note}")
        lines.append("【好友命理档案】· " + "；".join(parts))

    return "\n".join(lines)
