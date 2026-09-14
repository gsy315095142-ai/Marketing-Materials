from sqlalchemy.orm import Session

from app.db.models import User, UserProfile
from app.fortune.calculator import fortune_fields
from app.profile.schemas import ProfileResponse, ProfileUpdateRequest


def _build_response(profile: UserProfile | None) -> ProfileResponse:
    if profile is None:
        return ProfileResponse(
            display_name=None,
            birth_date=None,
            mbti=None,
            **fortune_fields(None, None),
        )

    return ProfileResponse(
        display_name=profile.display_name,
        birth_date=profile.birth_date,
        mbti=profile.mbti,
        **fortune_fields(profile.birth_date, profile.birth_time),
    )


def get_profile(db: Session, user: User) -> ProfileResponse:
    profile = db.query(UserProfile).filter(UserProfile.user_id == user.id).first()
    return _build_response(profile)


def update_profile(db: Session, user: User, body: ProfileUpdateRequest) -> ProfileResponse:
    profile = db.query(UserProfile).filter(UserProfile.user_id == user.id).first()
    if profile is None:
        profile = UserProfile(user_id=user.id)
        db.add(profile)

    profile.display_name = body.display_name
    profile.birth_date = body.birth_date
    profile.birth_time = body.birth_time
    profile.mbti = body.mbti
    db.commit()
    db.refresh(profile)
    return _build_response(profile)
