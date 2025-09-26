# backend/models/SurveyModel.py
from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime

class SurveyOut(BaseModel):
    _id: str
    farmerId: str
    district: Optional[str] = None
    village: Optional[str] = None
    notes: Optional[str] = ""
    photoUrl: Optional[str] = None
    createdAt: Optional[datetime] = None

    class Config:
        orm_mode = True
