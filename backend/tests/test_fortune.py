"""命理推算纯函数测试：预期值均经线上系统实测校准，锁死推算口径不回归。

锚点依据：calculator.py 日柱锚点注释——1900-01-01 为甲戌日、2000-01-01 为戊午日。
"""

from datetime import date, time

from app.fortune.calculator import (
    calc_chinese_zodiac,
    calc_day_master,
    calc_five_element,
    calc_nayin,
    calc_zodiac_sign,
    compute_fortune,
    format_lunar,
    fortune_fields,
)


def test_day_master_known_anchors():
    # 1900-01-01 甲戌日 → 天干甲 → 甲木
    assert calc_day_master(date(1900, 1, 1)) == "甲木"
    # 2000-01-01 戊午日 → 天干戊 → 戊土
    assert calc_day_master(date(2000, 1, 1)) == "戊土"
    assert calc_day_master(date(1995, 3, 4)) == "甲木"
    assert calc_day_master(date(2000, 12, 25)) == "丁火"


def test_format_lunar():
    assert format_lunar(date(1995, 3, 4), time(14, 30)) == "乙亥年 二月初四 未时"
    assert format_lunar(date(2000, 12, 25), None) == "庚辰年 冬月三十"


def test_zodiac_sign_boundaries():
    assert calc_zodiac_sign(date(1995, 3, 4)) == "双鱼座"
    assert calc_zodiac_sign(date(2000, 12, 25)) == "摩羯座"
    # 边界日：摩羯/水瓶、射手/摩羯、巨蟹/狮子
    assert calc_zodiac_sign(date(2001, 1, 19)) == "摩羯座"
    assert calc_zodiac_sign(date(2001, 1, 20)) == "水瓶座"
    assert calc_zodiac_sign(date(2001, 12, 21)) == "射手座"
    assert calc_zodiac_sign(date(2001, 12, 22)) == "摩羯座"
    assert calc_zodiac_sign(date(2001, 7, 22)) == "巨蟹座"
    assert calc_zodiac_sign(date(2001, 7, 23)) == "狮子座"


def test_year_pillars():
    assert calc_chinese_zodiac(1995) == "猪"
    assert calc_chinese_zodiac(2000) == "龙"
    assert calc_five_element(1995) == "木"  # 乙亥年，天干乙属木
    assert calc_five_element(2000) == "金"  # 庚辰年，天干庚属金
    assert calc_nayin(1995) == "山头火"
    assert calc_nayin(2000) == "白蜡金"


def test_compute_fortune_empty():
    r = compute_fortune(None, None)
    assert (r.lunar, r.zodiac_sign, r.chinese_zodiac, r.five_element, r.nayin, r.day_master) == (
        None, None, None, None, None, None,
    )
    assert r.birth_time_display == "未填"
    # 只有时间没有日期：推算字段全空，但时间照常展示
    r2 = compute_fortune(None, time(14, 30))
    assert r2.birth_time_display == "14:30"


def test_fortune_fields():
    fields = fortune_fields(date(1995, 3, 4), time(14, 30))
    assert fields == {
        "birth_time": "14:30",
        "lunar": "乙亥年 二月初四 未时",
        "zodiac_sign": "双鱼座",
        "chinese_zodiac": "猪",
        "five_element": "木",
        "nayin": "山头火",
        "day_master": "甲木",
        "birth_time_display": "14:30",
    }
    empty = fortune_fields(None, None)
    assert empty["birth_time"] is None
    assert empty["day_master"] is None
    assert empty["birth_time_display"] == "未填"
