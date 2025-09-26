# models/ClaimModel.py
from pydantic import BaseModel, Field
from typing import List, Optional

class ClaimBase(BaseModel):
    ticket_id: str
    farmer_id: str
    assessor_id: Optional[str] = None
    disaster_type: Optional[str] = None
    crop: Optional[str] = None
    crop_variety: Optional[str] = None
    estimated_area_ha: Optional[float] = None
    damaged_area_ha: Optional[float] = None
    yield_per_ha: Optional[float] = None
    price_per_unit: Optional[float] = None
    compensation_rate: Optional[float] = 0.8
    percent_damage: Optional[float] = None
    estimated_loss_amount: Optional[float] = None
    claim_amount: Optional[float] = None
    notes: Optional[str] = None
    photos: Optional[List[str]] = []
    status: Optional[str] = "draft"

class ClaimCreate(ClaimBase):
    pass

class ClaimInDB(ClaimBase):
   id: Optional[str] = None
   status: Optional[str] = "pending"
   decision_at: Optional[str] = None
   decision_by: Optional[str] = None
   decision_remarks: Optional[str] = None
