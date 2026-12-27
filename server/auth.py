import logging

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from sqlalchemy import or_
from database import get_db
from models import User
from schemas import RefreshRequest, Token, UserOut
from enums import Role
from security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    verify_password,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth", tags=["auth"])
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")


@router.post("/login", response_model=Token)
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    username = form_data.username.strip()

    user = (
        db.query(User)
        .filter(
            or_(
                User.username == username,
                User.email == username,
            )
        )
        .first()
    )

    if user is None or not user.password:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="פרטי התחברות שגויים",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        ok = verify_password(form_data.password, user.password)
    except ValueError as e:
        # hash פגום במסד — לא 500, אלא 401 עם לוג
        logger.warning("verify_password failed: %s", e)
        ok = False

    if not ok:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="פרטי התחברות שגויים",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="המשתמש לא פעיל")

    return _issue_tokens(user)


def _issue_tokens(user: User) -> Token:
    return Token(
        access_token=create_access_token(user),
        refresh_token=create_refresh_token(user.id),
    )


@router.post("/refresh", response_model=Token)
def refresh(body: RefreshRequest, db: Session = Depends(get_db)):
    """מחליף refresh token תקף בזוג טוקנים חדש (rotation)."""
    user_id = decode_token(body.refresh_token, expected_type="refresh")
    user = db.get(User, user_id) if user_id is not None else None
    if user is None or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="refresh token לא תקין או שפג תוקפו",
            headers={"WWW-Authenticate": "Bearer"},
        )
    # טוקן חדש נבנה מהמסד, כך שתפקיד שהשתנה מתעדכן בלקוח
    return _issue_tokens(user)


def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:
    user_id = decode_token(token)
    if user_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="טוקן לא תקין או שפג תוקפו",
            headers={"WWW-Authenticate": "Bearer"},
        )
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=401, detail="משתמש לא קיים")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="המשתמש לא פעיל")
    return user


def require_roles(*allowed: Role):
    """תלות שמאפשרת גישה רק לתפקידים הנתונים."""

    def checker(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in allowed:
            raise HTTPException(status_code=403, detail="אין הרשאה לפעולה זו")
        return current_user

    return checker


@router.get("/me", response_model=UserOut)
def read_me(current_user: User = Depends(get_current_user)):
    return current_user