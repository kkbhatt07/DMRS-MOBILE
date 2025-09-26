# models/ticket_models.py
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Any
from datetime import datetime

class TicketMeta(BaseModel):
    ticket_id: Optional[str] = None
    created_at: Optional[datetime] = None
    incident: Optional[str] = None
    incident_title: Optional[str] = None

class FarmerSnapshot(BaseModel):
    name: Optional[str] = None
    farmer_id: Optional[str] = None
    mobile_no: Optional[str] = None
    state: Optional[str] = None
    district: Optional[str] = None
    sub_district: Optional[str] = None
    village: Optional[str] = None
    survey_no: Optional[str] = None
    crop: Optional[str] = None
    # allow extra fields if you sometimes store other keys
    class Config:
        extra = "allow"

class TicketBase(BaseModel):
    farmers_photos: Optional[List[str]] = Field(default_factory=list)
    farm_photos: Optional[List[str]] = Field(default_factory=list)
    crop: Optional[str] = None
    extremity: Optional[str] = None
    support: Optional[str] = None
    survey: Optional[str] = None

class TicketCreate(TicketBase):
    ticket_meta: Optional[TicketMeta] = None
    farmer: Optional[FarmerSnapshot] = None

class TicketInDB(TicketBase):
    id: Optional[str] = Field(default=None, alias="_id")
    ticket_meta: Optional[TicketMeta] = None
    farmer: Optional[FarmerSnapshot] = None

    model_config = ConfigDict(
        populate_by_name=True,
        arbitrary_types_allowed=True
    )
