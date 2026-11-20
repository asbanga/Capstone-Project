# Every query is scoped to the current user. Another user's entry -> 404, never 403.
from datetime import datetime
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Response, status
from pydantic import BaseModel, ConfigDict, Field, field_validator
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from app.db import get_session
from app.models import JournalEntry, User
from app.routers.auth import get_current_user  

router = APIRouter(prefix="/journal", tags=["journal"])

EntryStatus = Literal["want_to_try", "tried"]  
NOTES_MAX = 5000  #stops zip bombs
NAME_MAX = 120 

#from what ive read the way sql academy takes commands stops the threat of SQL injections, so thats why there are none here. If we did an f-string, it would be vulnerable but like lets just not do that

class EntryCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    place_id: str = Field(min_length=1, max_length=255)
    name: str = Field(min_length=1, max_length=NAME_MAX)
    status: EntryStatus
    notes: str = Field(default="", max_length=NOTES_MAX)  #sends "" for no notes


class EntryUpdate(BaseModel):
    #only the fields that changed are sent.
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    name: str | None = Field(default=None, min_length=1, max_length=NAME_MAX)
    status: EntryStatus | None = None
    notes: str | None = Field(default=None, max_length=NOTES_MAX)

    @field_validator("status", "notes", "name")
    @classmethod
    def not_null(cls, v):
        if v is None:
            raise ValueError("field cannot be null")
        return v



class EntryPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    place_id: str
    name: str
    status: EntryStatus
    notes: str
    created_at: datetime 
 

    @field_validator("notes", mode="before")
    @classmethod
    def null_notes_to_empty(cls, v):
        return "" if v is None else v


class EntryList(BaseModel):
    entries: list[EntryPublic]



def get_owned_entry(entry_id: str, user: User, session: Session) -> JournalEntry:
    entry = session.exec(
        select(JournalEntry).where(
            JournalEntry.id == entry_id,
            JournalEntry.user_id == user.id,
        )
    ).first()
    if entry is None:
        raise HTTPException(status_code=404, detail="Journal entry not found")
    return entry



@router.post("", status_code=status.HTTP_201_CREATED, response_model=EntryPublic)
def create_entry(
    body: EntryCreate,
    session: Session = Depends(get_session),
    user: User = Depends(get_current_user),
):
    entry = JournalEntry(user_id=user.id, **body.model_dump())
    session.add(entry)
    try:
        session.commit()
    except IntegrityError:
        session.rollback()
        raise HTTPException(status_code=409, detail="This place is already in your journal")
    session.refresh(entry)
    return entry


@router.get("", response_model=EntryList)
def list_entries(
    session: Session = Depends(get_session),
    user: User = Depends(get_current_user),
):
    entries = session.exec(
        select(JournalEntry)
        .where(JournalEntry.user_id == user.id)
        .order_by(JournalEntry.created_at.desc(), JournalEntry.id.desc())  #newest first
    ).all()
    return {"entries": entries}


@router.patch("/{entry_id}", response_model=EntryPublic)
def update_entry(
    entry_id: str,
    body: EntryUpdate,
    session: Session = Depends(get_session),
    user: User = Depends(get_current_user),
):
    entry = get_owned_entry(entry_id, user, session)
    changes = body.model_dump(exclude_unset=True) 
    if not changes:
        return entry
    for field, value in changes.items():
        setattr(entry, field, value)
    session.add(entry)
    session.commit()  
    session.refresh(entry)
    return entry  

@router.delete("/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_entry(
    entry_id: str,
    session: Session = Depends(get_session),
    user: User = Depends(get_current_user),
):
    entry = get_owned_entry(entry_id, user, session)
    session.delete(entry)
    session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
