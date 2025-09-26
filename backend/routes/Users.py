# backend/routes/Users.py
from fastapi import APIRouter, Query, Response
from fastapi.responses import StreamingResponse
import io
import csv
import json
from typing import Optional, List
from config.db import get_collection, get_users_collection

router = APIRouter(prefix="/api/v1/user_v2", tags=["users"])

def _make_filter_from_district(district: Optional[str]):
    if not district:
        return {}
    parts = [p.strip() for p in district.split(",") if p.strip()]
    if len(parts) == 1:
        # case-insensitive exact match attempts on common fields
        val = parts[0]
        return {"$or": [
            {"district": {"$regex": f"^{val}$", "$options": "i"}},
            {"dtname": {"$regex": f"^{val}$", "$options": "i"}},
            {"districtName": {"$regex": f"^{val}$", "$options": "i"}},
            {"dt": {"$regex": f"^{val}$", "$options": "i"}}
        ]}
    else:
        regexes = [{"$regex": f"^{p}$", "$options": "i"} for p in parts]
        return {"$or": [
            {"district": {"$in": regexes}},
            {"dtname": {"$in": regexes}}
        ]}

@router.get("/", summary="List user_v2 documents (JSON)")
async def list_users(district: Optional[str] = Query(None), limit: int = Query(1000, gt=0, le=20000), skip: int = Query(0, ge=0)):
    coll = get_collection("user_v2") if hasattr(__import__("config.db"), "get_collection") else get_users_collection()
    cursor = coll.find(_make_filter_from_district(district)).skip(skip).limit(limit)
    docs = []
    async for d in cursor:
        # convert ObjectId to string if present
        if "_id" in d:
            try:
                d["_id"] = str(d["_id"])
            except:
                pass
        docs.append(d)
    return {"count": len(docs), "data": docs}

@router.get("/export.csv", summary="Export user_v2 as CSV")
async def export_users_csv(district: Optional[str] = Query(None)):
    coll = get_collection("user_v2") if hasattr(__import__("config.db"), "get_collection") else get_users_collection()
    cursor = coll.find(_make_filter_from_district(district))

    # build header keys from first N docs to avoid scanning entire collection for huge datasets
    keys = []
    docs = []
    count = 0
    async for d in cursor:
        # convert _id
        if "_id" in d:
            try:
                d["_id"] = str(d["_id"])
            except:
                pass
        docs.append(d)
        for k in d.keys():
            if k not in keys:
                keys.append(k)
        count += 1

    # streaming response via in-memory buffer (ok for small-medium exports)
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(keys)
    for d in docs:
        row = []
        for k in keys:
            v = d.get(k, "")
            # stringify objects/arrays
            if isinstance(v, (dict, list)):
                v = json.dumps(v, ensure_ascii=False)
            row.append(v)
        writer.writerow(row)

    buf.seek(0)
    filename = f"user_v2_export.csv"
    headers = {
        "Content-Disposition": f'attachment; filename="{filename}"',
        "Content-Type": "text/csv; charset=utf-8"
    }
    return Response(content=buf.getvalue(), media_type="text/csv", headers=headers)
