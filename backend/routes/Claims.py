# backend/routes/Claims.py
import os
from uuid import uuid4
from datetime import datetime
from typing import List, Optional, Dict, Any
from fastapi import APIRouter, HTTPException, UploadFile, File, Body, status
from pydantic import BaseModel
from bson import ObjectId

from config.db import database  # adapt to your project database import
from models.ClaimModel import ClaimCreate

router = APIRouter(prefix="/api/v1/claims", tags=["claims"])

UPLOAD_DIR = "uploads/claims"
os.makedirs(UPLOAD_DIR, exist_ok=True)


# ---------------------------
# Basic create / read / upload
# ---------------------------

@router.post("/", status_code=status.HTTP_201_CREATED)
async def create_claim(payload: ClaimCreate = Body(...)):
    doc = payload.dict()
    now_iso = datetime.utcnow().isoformat()
    doc["created_at"] = now_iso
    doc.setdefault("photos", [])
    doc.setdefault("status", "pending")
    doc.setdefault(
        "history",
        [
            {
                "status": "pending",
                "action_by": None,
                "remarks": None,
                "action_at": now_iso,
            }
        ],
    )
    res = await database.claims.insert_one(doc)
    doc["_id"] = str(res.inserted_id)
    return doc


@router.post("/{claim_id}/photos", status_code=200)
async def upload_claim_photos(claim_id: str, files: List[UploadFile] = File(...)):
    try:
        claim_obj_id = ObjectId(claim_id)
    except Exception:
        raise HTTPException(400, "Invalid claim id")

    claim_doc = await database.claims.find_one({"_id": claim_obj_id})
    if not claim_doc:
        raise HTTPException(404, "Claim not found")

    saved_paths = []
    for f in files:
        fname = f"{uuid4().hex}_{f.filename}"
        file_path = os.path.join(UPLOAD_DIR, fname)
        contents = await f.read()
        with open(file_path, "wb") as fh:
            fh.write(contents)
        saved_paths.append(file_path)

    await database.claims.update_one(
        {"_id": claim_obj_id}, {"$push": {"photos": {"$each": saved_paths}}}
    )

    return {"photos": saved_paths}


@router.get("/ticket/{ticket_id}")
async def get_claims_by_ticket(ticket_id: str):
    cursor = database.claims.find({"ticket_id": ticket_id})
    docs = []
    async for d in cursor:
        d["_id"] = str(d["_id"])
        docs.append(d)
    return docs


@router.get("/farmer/{farmer_id}")
async def get_claims_by_farmer(farmer_id: str):
    cursor = database.claims.find({"farmer_id": farmer_id})
    docs = []
    async for d in cursor:
        d["_id"] = str(d["_id"])
        docs.append(d)
    return docs


@router.get("/{claim_id}")
async def get_claim(claim_id: str):
    try:
        objid = ObjectId(claim_id)
    except Exception:
        raise HTTPException(400, "Invalid claim id")
    d = await database.claims.find_one({"_id": objid})
    if not d:
        raise HTTPException(404, "Claim not found")
    d["_id"] = str(d["_id"])
    return d


@router.get("/", status_code=200)
async def get_all_claims():
    cursor = database.claims.find({})
    docs = []
    async for d in cursor:
        d["_id"] = str(d["_id"])
        docs.append(d)
    return docs


