from pydantic import BaseModel
from typing import List
from datetime import datetime
from uuid import uuid4

class Ticket(BaseModel):
    id: str
    farmers_photos: List[str]
    farm_photos: List[str]
    crop: str
    extremity: str
    support: str
    survey: str
    created_at: datetime

# In real projects: replace this with MongoDB or SQLAlchemy
tickets_db = []
