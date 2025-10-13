# backend/routes/Farmers.py
from fastapi import APIRouter, Query, Response, HTTPException
from fastapi.responses import StreamingResponse
from typing import Optional, List, AsyncIterator, Dict, Any
import io, csv, json, re
from config.db import get_collection, get_users_collection

router = APIRouter(prefix="/api/v1/farmers", tags=["farmers"])


def _make_filter_from_district(district: Optional[str]):
    if not district:
        return {}
    parts = [p.strip() for p in district.split(",") if p.strip()]
    if len(parts) == 1:
        val = re.escape(parts[0])
        return {"$or": [
            {"district": {"$regex": f"^{val}$", "$options": "i"}},
            {"dtname": {"$regex": f"^{val}$", "$options": "i"}},
            {"districtName": {"$regex": f"^{val}$", "$options": "i"}},
            {"District": {"$regex": f"^{val}$", "$options": "i"}},
            {"dt": {"$regex": f"^{val}$", "$options": "i"}}
        ]}
    else:
        regexes = [{"$regex": f"^{re.escape(p)}$", "$options": "i"} for p in parts]
        return {"$or": [
            {"district": {"$in": regexes}},
            {"dtname": {"$in": regexes}},
            {"District": {"$in": regexes}}
        ]}


def _make_text_filter(q: Optional[str]):
    if not q:
        return None
    qre = {"$regex": re.escape(q), "$options": "i"}
    return {"$or": [
        {"Farmer_Name": qre},
        {"name": qre},
        {"Mobile_No": qre},
        {"mobile": qre},
        {"Village_Name": qre},
        {"village": qre},
        {"Crop_Name": qre},
        {"crop": qre}
    ]}


def _merge_filters(a: dict, b: Optional[dict]):
    if not a:
        return b or {}
    if not b:
        return a or {}
    return {"$and": [a, b]}


def _parse_number(v):
    if v is None:
        return None
    try:
        return float(str(v).strip())
    except Exception:
        return None


def _extract_lat_lng_from_wkt(doc: Dict[str, Any]) -> Dict[str, Optional[float]]:
    """
    Best-effort extraction of a single lat/lng from WKT geometry fields.
    Will return {'lat': float_or_None, 'lng': float_or_None}
    WKT commonly uses "POLYGON((lon lat, ...))" or "MULTIPOLYGON(((lon lat, ...)))"
    We take the first coordinate pair found.
    """
    # explicit fields first
    for k in ("lat", "LAT", "latitude", "Longitude", "lng", "LNG"):
        if k in doc and doc[k] not in (None, ''):
            val = _parse_number(doc[k])
            # we don't know if it's lat or lng here; try common naming
            if k.lower().startswith('lat'):
                return {"lat": val, "lng": _parse_number(doc.get("lng") or doc.get("LNG") or doc.get("longitude"))}
            if k.lower().startswith('lng') or k.lower().startswith('long'):
                return {"lat": _parse_number(doc.get("lat") or doc.get("LAT") or doc.get("latitude")), "lng": val}
    # attempt to parse geometry_wkt or geometry
    g = doc.get("geometry_wkt") or doc.get("geometry") or doc.get("geometryWKT") or ""
    if g and isinstance(g, str):
        m = re.search(r'(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)', g)
        if m:
            # WKT is lon lat -> convert to lng=lon, lat=lat
            lon = _parse_number(m.group(1))
            lat = _parse_number(m.group(2))
            if lat is not None and lon is not None:
                return {"lat": lat, "lng": lon}
    # fallback
    return {"lat": None, "lng": None}


def _normalize_doc(d: Dict[str, Any]) -> Dict[str, Any]:
    """
    Map varying DB fields to the shape the frontend expects.
    Also removes sensitive fields like 'password' before returning.
    """
    # remove sensitive or internal fields before exposing
    doc = dict(d)  # shallow copy
    doc.pop("password", None)
    # turn _id to string (if present)
    if "_id" in doc:
        try:
            doc["_id"] = str(doc["_id"])
        except Exception:
            pass

    latlng = _extract_lat_lng_from_wkt(doc)

    normalized = {
        "Farmer_Name": doc.get("Farmer_Name") or doc.get("name") or "",
        "Mobile_No": doc.get("Mobile_No") or doc.get("mobile") or doc.get("mobile_no") or "",
        "State": doc.get("State") or doc.get("state") or "",
        "District": doc.get("District") or doc.get("district") or doc.get("dtname") or "",
        "Sub_District": doc.get("Sub_District") or doc.get("sub_district") or doc.get("SubDistrict") or "",
        "Village_Name": doc.get("Village_Name") or doc.get("village") or "",
        "Survey_No": doc.get("Survey_No") or doc.get("survey_no") or "",
        "Crop_Name": doc.get("Crop_Name") or doc.get("crop") or "",
        "Season": doc.get("Season") or "",
        "Year": doc.get("Year") or doc.get("year") or "",
        "CropID": doc.get("CropID") or doc.get("cropId") or "",
        "FarmerID": str(doc.get("FarmerID") or doc.get("farmerID") or doc.get("farmer_id") or doc.get("_id") or ""),
        "Crop_Area": doc.get("Crop_Area") or doc.get("crop_area") or doc.get("farm_area") or "",
        # lat/lng numeric or None
        "lat": latlng.get("lat"),
        "lng": latlng.get("lng"),
        # keep raw doc if frontend needs it
        "raw": doc
    }
    return normalized


@router.get("/", summary="List farmers (JSON)")
async def list_farmers(
    district: Optional[str] = Query(None, description="District name (single or comma-separated)"),
    disaster: Optional[str] = Query(None, description="Optional disaster/event filter"),
    q: Optional[str] = Query(None, description="Optional text search across common fields"),
    limit: int = Query(1000, gt=0, le=20000),
    skip: int = Query(0, ge=0)
):
    # use your actual collection name
    coll = get_collection("users_v2") if hasattr(__import__("config.db"), "get_collection") else get_users_collection()

    base_filter = _make_filter_from_district(district)
    text_filter = _make_text_filter(q)
    filt = _merge_filters(base_filter, text_filter)

    if disaster:
        dre = {"$regex": re.escape(disaster), "$options": "i"}
        filt = _merge_filters(filt, {"$or": [{"disaster": dre}, {"Disaster": dre}, {"event": dre}]})

    cursor = coll.find(filt).skip(skip).limit(limit)
    docs = []
    async for d in cursor:
        docs.append(_normalize_doc(d))
    return {"count": len(docs), "data": docs}


# streaming CSV generator that writes normalized rows
async def _csv_row_generator(cursor) -> AsyncIterator[bytes]:
    keys = ["Farmer_Name", "Mobile_No", "State", "District", "Sub_District",
            "Village_Name", "Survey_No", "Crop_Name", "Season", "Year",
            "CropID", "FarmerID", "Crop_Area", "lat", "lng"]
    # header
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(keys)
    chunk = output.getvalue()
    yield chunk.encode("utf-8")
    output.seek(0)
    output.truncate(0)

    async for raw_doc in cursor:
        norm = _normalize_doc(raw_doc)
        row = []
        for k in keys:
            v = norm.get(k, "")
            if isinstance(v, (dict, list)):
                v = json.dumps(v, ensure_ascii=False)
            row.append(v)
        writer.writerow(row)
        chunk = output.getvalue()
        yield chunk.encode("utf-8")
        output.seek(0)
        output.truncate(0)


@router.get("/export.csv", summary="Export farmers as CSV")
async def export_farmers_csv(
    district: Optional[str] = Query(None),
    disaster: Optional[str] = Query(None),
    q: Optional[str] = Query(None)
):
    coll = get_collection("users_v2") if hasattr(__import__("config.db"), "get_collection") else get_users_collection()
    base_filter = _make_filter_from_district(district)
    text_filter = _make_text_filter(q)
    filt = _merge_filters(base_filter, text_filter)
    if disaster:
        dre = {"$regex": re.escape(disaster), "$options": "i"}
        filt = _merge_filters(filt, {"$or": [{"disaster": dre}, {"Disaster": dre}, {"event": dre}]})

    cursor = coll.find(filt)
    generator = _csv_row_generator(cursor)
    headers = {
        "Content-Disposition": 'attachment; filename="farmers_export.csv"',
        "Content-Type": "text/csv; charset=utf-8"
    }
    return StreamingResponse(generator, headers=headers, media_type="text/csv")
