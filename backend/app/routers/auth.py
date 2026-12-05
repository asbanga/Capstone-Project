from datetime import datetime, timedelta, timezone

import jwt #this handles log in tokens. after a set time will ask the user to log back in. 30 days good?
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from app.config import settings
from app.db import get_session  # adjust to wherever your session dependency lives
from app.models import User

router = APIRouter(prefix="/auth", tags=["auth"])

# argon2id with the library's recommended defaults
ph = PasswordHasher()

# Verified against when the email doesn't exist, so login takes about the same time whether or not an account exists (avoids leaking which emails are registered)
DUMMY_HASH = ph.hash("fake-hash-for-when-email-does-not-exist-or-something")

ALGORITHM = "HS256"
ACCESS_TOKEN_HOURS = 24 * 30

bearer_scheme = HTTPBearer(auto_error=False)



class RegisterRequest(BaseModel): #what we need from fastAPI for registering
    email: EmailStr
    password: str = Field(min_length=8, max_length=128) #this is asking for a min password of 8, but should we reduce for user flexibility? prob not that deep
    display_name: str = Field(min_length=1, max_length=100)


class LoginRequest(BaseModel): #what we need from fastAPI for logging in
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserOut(BaseModel):#should be what the api sends back. same for auth response
    id: str
    email: str
    display_name: str


class AuthResponse(BaseModel):
    user: UserOut
    access_token: str



def normalize_email(email: str) -> str:
    # DB requires lowercase emails (BE-T-08). Use for register AND login.
    return email.strip().lower()


def create_access_token(user_id: str) -> str: 
    expires = datetime.now(timezone.utc) + timedelta(hours=ACCESS_TOKEN_HOURS)
    return jwt.encode(
        {"sub": user_id, "exp": expires},
        settings.jwt_secret.get_secret_value(),
        algorithm=ALGORITHM,
    )


def auth_response(user: User) -> AuthResponse: #builds the reply to login. shared for registeration and login
    return AuthResponse(
        user=UserOut(id=user.id, email=user.email, display_name=user.display_name),
        access_token=create_access_token(user.id),
    )


def get_current_user( #stops needing lines of code checking tokens everywhere
    creds: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    session: Session = Depends(get_session),
) -> User:
    """Dependency for protected routes: reads 'Authorization: Bearer <token>'."""
    unauthorized = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Not authenticated",
        headers={"WWW-Authenticate": "Bearer"},
    )
    if creds is None:
        raise unauthorized #no auth header means no access
    try:
        payload = jwt.decode(
            creds.credentials, settings.jwt_secret.get_secret_value(), algorithms=[ALGORITHM]
        )
    except jwt.PyJWTError:  # bad signature, malformed, or expired
        raise unauthorized
    user = session.get(User, payload.get("sub"))
    if user is None: #looks at user id in the token. if user id was deleted the token stops working (like user deleting account we dont want them to keep accessing a currently logged in session like on another device)
        raise unauthorized
    return user


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, session: Session = Depends(get_session)):
    user = User(
        email=normalize_email(payload.email),
        password_hash=ph.hash(payload.password),
        display_name=payload.display_name.strip(),
    )
    session.add(user)
    try:
        session.commit()
    except IntegrityError:
        session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with that email already exists", #as this currently stands this counteracts the dummy hashing, so do we want to pivot to saying "finish in email inbox" or something or do we abandon the email protection
        )
    session.refresh(user)
    return auth_response(user)


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, session: Session = Depends(get_session)):
    invalid = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid email or password",  # same message for both failure cases
    )

    user = session.exec(
        select(User).where(User.email == normalize_email(payload.email))
    ).first()

    stored_hash = user.password_hash if user else DUMMY_HASH
    try:
        ph.verify(stored_hash, payload.password)
    except (VerificationError, InvalidHashError):
        raise invalid
    if user is None:  # dummy hash matched; still not a real account
        raise invalid

    # If the argon2 parameters were strengthened since this hash was made, upgrade it.
    if ph.check_needs_rehash(user.password_hash):
        user.password_hash = ph.hash(payload.password)
        session.add(user)
        session.commit()
        session.refresh(user)

    return auth_response(user)


@router.get("/me", response_model=UserOut)
def me(current_user: User = Depends(get_current_user)):
    """Handy for testing that a token works; also useful for the app on startup."""
    return UserOut(
        id=current_user.id,
        email=current_user.email,
        display_name=current_user.display_name,
    )
