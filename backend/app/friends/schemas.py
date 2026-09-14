from datetime import date, time

from pydantic import BaseModel, Field


class FriendCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=64)
    birth_date: date
    birth_time: time | None = None
    mbti: str | None = Field(default=None, max_length=8)
    note: str | None = Field(default=None, max_length=128)


class FriendUpdateRequest(FriendCreateRequest):
    pass


class FriendResponse(BaseModel):
    id: int
    name: str
    birth_date: date
    birth_time: str | None
    mbti: str | None
    note: str | None
    lunar: str | None
    zodiac_sign: str | None
    chinese_zodiac: str | None
    five_element: str | None
    nayin: str | None
    day_master: str | None
    birth_time_display: str | None
