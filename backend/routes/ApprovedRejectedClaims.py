# backend/routes/decision_routes.py
from fastapi import APIRouter, HTTPException, Path, Body, status
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from bson import ObjectId
import copy

# import your Motor/Mongo database handle
# adjust path if your project uses a different import
from config.db import database

# Router with base prefix '/api/v1'
decision_router = APIRouter(prefix="/api/v1", tags=["claims", "approval"])

# --- Pydantic models ---
class DecisionPayload(BaseModel):
    approver_id: str = Field(..., description="User id or name who approved/rejected")
    remarks: Optional[str] = Field(None, description="Optional remarks for the decision")

# --- helpers ---
def _oid_or_400(id_str: str):
    try:
        return ObjectId(id_str)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid id format")

def _serialize_doc(doc: dict) -> dict:
    """Return a JSON-serializable shallow copy of a Mongo document (ObjectId -> str, datetime -> iso)."""
    if not doc:
        return doc
    out = {}
    for k, v in doc.items():
        if isinstance(v, ObjectId):
            out[k] = str(v)
        elif isinstance(v, datetime):
            out[k] = v.isoformat()
        else:
            out[k] = v
    # ensure top-level _id is a string
    if "_id" in out and not isinstance(out["_id"], str):
        out["_id"] = str(out["_id"])
    return out

# --- Main approve endpoint ---
@decision_router.post("/claims/{claim_id}/approve", status_code=200)
async def approve_claim(
    claim_id: str = Path(..., description="Claim _id to approve"),
    payload: DecisionPayload = Body(...),
):
    claims_col = database["claims"]
    approved_col = database["approved_claims"]

    oid = _oid_or_400(claim_id)
    claim = await claims_col.find_one({"_id": oid})
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")

    # if already approved, respond with 400
    if claim.get("status") == "approved":
        raise HTTPException(status_code=400, detail="Claim already approved")

    decision_at = datetime.utcnow()

    # Update original claim with new status + decision metadata
    update_doc = {
        "$set": {
            "status": "approved",
            "decision_at": decision_at,
            "decision_by": payload.approver_id,
            "decision_remarks": payload.remarks,
        }
    }
    await claims_col.update_one({"_id": oid}, update_doc)

    # Prepare audit copy: shallow copy of the claim at time of decision
    audit_doc = copy.deepcopy(claim)
    # convert original ObjectId to string so audit doc has stable id and is serializable
    original_oid = audit_doc.get("_id")
    audit_doc["original_claim_id"] = str(original_oid) if original_oid is not None else claim_id

    # Remove the Mongo ObjectId so Mongo assigns a new _id for the audit doc
    # (if you prefer to preserve the same _id, store it as 'original_claim_id' and leave _id alone)
    audit_doc.pop("_id", None)

    # add decision-specific fields
    audit_doc["approved_at"] = decision_at
    audit_doc["approved_by"] = payload.approver_id
    audit_doc["remarks"] = payload.remarks
    audit_doc["status"] = "approved"

    insert_result = await approved_col.insert_one(audit_doc)
    # fetch inserted doc to return to caller
    inserted = await approved_col.find_one({"_id": insert_result.inserted_id})
    serialized = _serialize_doc(inserted)

    return JSONResponse(status_code=200, content={"detail": "Claim approved", "claim": serialized, "claim_id": claim_id})


# --- Main reject endpoint ---
@decision_router.post("/claims/{claim_id}/reject", status_code=200)
async def reject_claim(
    claim_id: str = Path(..., description="Claim _id to reject"),
    payload: DecisionPayload = Body(...),
):
    claims_col = database["claims"]
    rejected_col = database["rejected_claims"]

    oid = _oid_or_400(claim_id)
    claim = await claims_col.find_one({"_id": oid})
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")

    if claim.get("status") == "rejected":
        raise HTTPException(status_code=400, detail="Claim already rejected")

    decision_at = datetime.utcnow()

    # Update original claim
    await claims_col.update_one(
        {"_id": oid},
        {
            "$set": {
                "status": "rejected",
                "decision_at": decision_at,
                "decision_by": payload.approver_id,
                "decision_remarks": payload.remarks,
            }
        },
    )

    # Prepare audit copy
    audit_doc = copy.deepcopy(claim)
    original_oid = audit_doc.get("_id")
    audit_doc["original_claim_id"] = str(original_oid) if original_oid is not None else claim_id
    audit_doc.pop("_id", None)

    audit_doc["rejected_at"] = decision_at
    audit_doc["rejected_by"] = payload.approver_id
    audit_doc["remarks"] = payload.remarks
    audit_doc["status"] = "rejected"

    insert_result = await rejected_col.insert_one(audit_doc)
    inserted = await rejected_col.find_one({"_id": insert_result.inserted_id})
    serialized = _serialize_doc(inserted)

    return JSONResponse(status_code=200, content={"detail": "Claim rejected", "claim": serialized, "claim_id": claim_id})


# --- Read endpoints for approved / rejected collections (top-level) ---
@decision_router.get("/approvedclaims", status_code=200)
async def list_approved(limit: int = 50, skip: int = 0):
    col = database["approved_claims"]
    cursor = col.find({}, sort=[("approved_at", -1)]).skip(skip).limit(limit)
    docs = []
    async for d in cursor:
        docs.append(_serialize_doc(d))
    return {"count": len(docs), "results": docs}


@decision_router.get("/approvedclaims/{doc_id}", status_code=200)
async def get_approved(doc_id: str = Path(..., description="Approved doc id")):
    col = database["approved_claims"]
    try:
        oid = _oid_or_400(doc_id)
        # first try as ObjectId
        doc = await col.find_one({"_id": oid})
    except HTTPException:
        # fallback: try by string original_claim_id
        doc = await col.find_one({"original_claim_id": doc_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Approved document not found")
    return {"claim": _serialize_doc(doc)}


@decision_router.get("/rejectedclaims", status_code=200)
async def list_rejected(limit: int = 50, skip: int = 0):
    col = database["rejected_claims"]
    cursor = col.find({}, sort=[("rejected_at", -1)]).skip(skip).limit(limit)
    docs = []
    async for d in cursor:
        docs.append(_serialize_doc(d))
    return {"count": len(docs), "results": docs}


@decision_router.get("/rejectedclaims/{doc_id}", status_code=200)
async def get_rejected(doc_id: str = Path(..., description="Rejected doc id")):
    col = database["rejected_claims"]
    try:
        oid = _oid_or_400(doc_id)
        doc = await col.find_one({"_id": oid})
    except HTTPException:
        doc = await col.find_one({"original_claim_id": doc_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Rejected document not found")
    return {"claim": _serialize_doc(doc)}


# --- Optional: item-style GETs under /claims/approved/{id} and /claims/rejected/{id} ---
@decision_router.get("/claims/approved/{doc_id}", status_code=200)
async def get_claims_approved_item(doc_id: str = Path(...)):
    # tries both approved_claims and fallback to original id mapping
    col = database["approved_claims"]
    try:
        oid = _oid_or_400(doc_id)
        doc = await col.find_one({"_id": oid})
    except HTTPException:
        doc = await col.find_one({"original_claim_id": doc_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Approved document not found")
    return {"claim": _serialize_doc(doc)}


@decision_router.get("/claims/rejected/{doc_id}", status_code=200)
async def get_claims_rejected_item(doc_id: str = Path(...)):
    col = database["rejected_claims"]
    try:
        oid = _oid_or_400(doc_id)
        doc = await col.find_one({"_id": oid})
    except HTTPException:
        doc = await col.find_one({"original_claim_id": doc_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Rejected document not found")
    return {"claim": _serialize_doc(doc)}
