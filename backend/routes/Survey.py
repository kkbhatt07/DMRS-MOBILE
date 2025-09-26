# backend/routes/Survey.py
import os
import uuid
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from fastapi.responses import FileResponse
import aiofiles
from bson import ObjectId

from config import db  # your existing config/db.py exports `database` and helper funcs
from models.SurveyModel import SurveyOut

router = APIRouter(prefix="/api/v1/survey", tags=["survey"])

# Make uploads dir
UPLOAD_DIR = "uploads/surveys"
os.makedirs(UPLOAD_DIR, exist_ok=True)

def _doc_to_out(d: dict):
    """Normalize a Mongo document to SurveyOut-compatible dict"""
    d = dict(d)
    d["_id"] = str(d.get("_id") or d.get("_id"))
    # leave createdAt as-is (Mongo returns datetime)
    return d

@router.post("/submit", response_model=SurveyOut)
async def submit_survey(
    farmerId: str = Form(...),
    district: str = Form(...),
    village: str = Form(...),
    notes: Optional[str] = Form(None),
    photo: Optional[UploadFile] = File(None),
):
    if not farmerId:
        raise HTTPException(status_code=400, detail="farmerId required")

    photo_url = None
    if photo:
        # generate unique filename
        ext = os.path.splitext(photo.filename)[1] or ".jpg"
        filename = f"{uuid.uuid4().hex}{ext}"
        dest_path = os.path.join(UPLOAD_DIR, filename)
        # save file async
        async with aiofiles.open(dest_path, "wb") as out_file:
            content = await photo.read()
            await out_file.write(content)
        # create a URL path that the frontend can fetch (see app.py mount)
        photo_url = f"/api/v1/survey/uploads/{filename}"

    doc = {
        "farmerId": farmerId,
        "district": district,
        "village": village,
        "notes": notes or "",
        "photoUrl": photo_url,
        "createdAt": datetime.utcnow(),
    }

    # Insert into DB (use your db.database handle)
    collection = db.database.get_collection("surveys")  # same pattern as other routes
    result = await collection.insert_one(doc)
    doc["_id"] = str(result.inserted_id)
    return _doc_to_out(doc)

@router.get("/farmer/{farmer_id}", response_model=List[SurveyOut])
async def get_surveys_by_farmer(farmer_id: str):
    collection = db.database.get_collection("surveys")
    cursor = collection.find({"farmerId": farmer_id}).sort("createdAt", -1)
    out = []
    async for d in cursor:
        out.append(_doc_to_out(d))
    return out

@router.get("/uploads/{filename}")
async def serve_upload(filename: str):
    file_path = os.path.join(UPLOAD_DIR, filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(file_path)
