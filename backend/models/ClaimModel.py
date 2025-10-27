# models/ClaimModel.py
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime
from enum import Enum

class DamageCategory(str, Enum):
    LESS_THAN_33 = "<33%"
    GREATER_THAN_33 = ">33%"

class ClaimBase(BaseModel):
    ticket_id: str
    farmer_id: str
    assessor_id: Optional[str] = None
    disaster_type: Optional[str] = None
    crop: Optional[str] = None
    crop_variety: Optional[str] = None
    estimated_area_ha: Optional[float] = None
    damaged_area_ha: Optional[float] = None
    # The frontend now sends a damage category dropdown ("<33%" or ">33%")
    damaged_percentage_category: Optional[DamageCategory] = None
    yield_per_ha: Optional[float] = None
    price_per_unit: Optional[float] = None
    compensation_rate: Optional[float] = Field(0.8, description="Default compensation rate (0-1)")
    percent_damage: Optional[float] = None
    estimated_loss_amount: Optional[float] = None
    claim_amount: Optional[float] = None
    notes: Optional[str] = None
    photos: List[str] = Field(default_factory=list)
    status: Optional[str] = "draft"

class ClaimCreate(ClaimBase):
    """
    Model used when creating a new claim.
    Inherits all fields from ClaimBase.
    """
    pass

class ClaimInDB(ClaimBase):
    """
    Model representing how a Claim is stored/returned from DB.
    Includes DB-managed fields like id, status, timestamps and decision info.
    """
    id: Optional[str] = None
    status: Optional[str] = "pending"
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    decision_at: Optional[datetime] = None
    decision_by: Optional[str] = None
    decision_remarks: Optional[str] = None
    