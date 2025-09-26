from fastapi import APIRouter, status, Body, Request, HTTPException
from typing import List
import base64, os, json
from uuid import uuid4
from bson import ObjectId

from config.db import database
from models.SendingTicketModel import TicketCreate, TicketInDB

router = APIRouter(
    prefix="/api/v1/tickets",
    tags=["tickets"]
)

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)


async def _save_uploadfile_to_disk(upload, prefix="file"):
    """
    Saves a starlette UploadFile to disk and returns the saved path.
    """
    filename = f"{prefix}_{uuid4().hex}.jpg"
    file_path = os.path.join(UPLOAD_DIR, filename)
    content = await upload.read()
    with open(file_path, "wb") as f:
        f.write(content)
    return file_path


# ===========================
# 🚀 Create Ticket (supports multipart/form-data AND JSON base64 fallback)
# ===========================
@router.post("/raise-ticket", status_code=status.HTTP_201_CREATED)
async def raise_ticket(request: Request):
    """
    Accepts either:
     - multipart/form-data:
         - file fields: farmers_photos (multiple), farm_photos (multiple)
         - optional URL lists: farmers_photo_urls[] / farm_photo_urls[]
         - fields: crop, extremity, support, survey (as Form or JSON-string fields)
         - optional 'farmer' or 'farmer_details' as JSON string
     - application/json:
         - JSON body matching TicketCreate (farmers_photos & farm_photos are base64 strings)
    """

    saved_farmers = []
    saved_farms = []
    payload = {}

    content_type = str(request.headers.get("content-type", "")).lower()

    # --- multipart/form-data handling ---
    if "multipart/form-data" in content_type:
        form = await request.form()

        def _load_maybe_json(value):
            if not value:
                return None
            try:
                return json.loads(value)
            except Exception:
                return value

        # Starlette FormData supports getlist
        if hasattr(form, "getlist"):
            farmer_uploads = form.getlist("farmers_photos") or []
            farm_uploads = form.getlist("farm_photos") or []
            # also accept names with [] e.g. farm_photos[]
            farmer_uploads += form.getlist("farmers_photos[]") or []
            farm_uploads += form.getlist("farm_photos[]") or []
        else:
            # fallback iteration
            farmer_uploads = [v for k, v in form.multi_items() if k in ("farmers_photos", "farmers_photos[]")]
            farm_uploads = [v for k, v in form.multi_items() if k in ("farm_photos", "farm_photos[]")]

        # Save UploadFile objects to disk
        for up in farmer_uploads:
            try:
                if hasattr(up, "filename"):  # UploadFile
                    path = await _save_uploadfile_to_disk(up, prefix="farmer")
                    saved_farmers.append(path)
            except Exception:
                continue

        for up in farm_uploads:
            try:
                if hasattr(up, "filename"):
                    path = await _save_uploadfile_to_disk(up, prefix="farm")
                    saved_farms.append(path)
            except Exception:
                continue

        # process "url" lists passed from client (remote URLs)
        farmer_urls = []
        farm_urls = []
        for k in form.keys():
            if k in ("farmers_photo_urls", "farmers_photo_urls[]"):
                v = form.getlist(k) if hasattr(form, "getlist") else [form[k]]
                farmer_urls += [x for x in v if isinstance(x, str)]
            if k in ("farm_photo_urls", "farm_photo_urls[]"):
                v = form.getlist(k) if hasattr(form, "getlist") else [form[k]]
                farm_urls += [x for x in v if isinstance(x, str)]

        saved_farmers += farmer_urls
        saved_farms += farm_urls

        payload["ticket_meta"] = _load_maybe_json(form.get("ticket_meta") or form.get("ticket_meta", None))
        payload["farmer"] = _load_maybe_json(form.get("farmer") or form.get("farmer_details"))
        payload["farmers_photos"] = []
        payload["farm_photos"] = []

        payload["crop"] = form.get("crop") or None
        payload["extremity"] = form.get("extremity") or None
        payload["support"] = form.get("support") or None
        payload["survey"] = form.get("survey") or None

    else:
        # --- assume JSON body (fallback) ---
        try:
            data = await request.json()
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid request body")

        farmers_b64 = data.get("farmers_photos") or []
        farm_b64 = data.get("farm_photos") or []

        # save base64 images to disk
        for b64 in farmers_b64:
            if not b64:
                continue
            try:
                raw = b64.split(",")[-1]
                file_path = os.path.join(UPLOAD_DIR, f"farmer_{uuid4().hex}.jpg")
                with open(file_path, "wb") as f:
                    f.write(base64.b64decode(raw))
                saved_farmers.append(file_path)
            except Exception:
                continue

        for b64 in farm_b64:
            if not b64:
                continue
            try:
                raw = b64.split(",")[-1]
                file_path = os.path.join(UPLOAD_DIR, f"farm_{uuid4().hex}.jpg")
                with open(file_path, "wb") as f:
                    f.write(base64.b64decode(raw))
                saved_farms.append(file_path)
            except Exception:
                continue

        payload = data

    # Build DB document
    ticket_doc = {
        "farmers_photos": saved_farmers,
        "farm_photos": saved_farms,
        "crop": payload.get("crop"),
        "extremity": payload.get("extremity"),
        "support": payload.get("support"),
        "survey": payload.get("survey"),
        "ticket_meta": payload.get("ticket_meta"),
        "farmer": payload.get("farmer") or payload.get("farmer_details")
    }

    result = await database["tickets"].insert_one(ticket_doc)
    return {"id": str(result.inserted_id), "message": "Ticket raised successfully"}


# ===========================
# Get all tickets (list)
# ===========================
@router.get("/", response_model=List[TicketInDB])
async def get_tickets(request: Request):
    tickets = []
    base_url = str(request.base_url).rstrip("/")
    async for ticket in database["tickets"].find({}):
        ticket["_id"] = str(ticket["_id"])
        farmers = ticket.get("farmers_photos", []) or []
        farms = ticket.get("farm_photos", []) or []

        def to_public(p):
            if not isinstance(p, str):
                return p
            name = os.path.basename(p)
            if p.startswith("http://") or p.startswith("https://"):
                return p
            return f"{base_url}/uploads/{name}"

        ticket["farmers_photos"] = [to_public(p) for p in farmers]
        ticket["farm_photos"] = [to_public(p) for p in farms]

        tickets.append(TicketInDB(**ticket))
    return tickets


# ===========================
# Get single ticket by id
# ===========================
@router.get("/{id}", response_model=TicketInDB)
async def get_ticket(id: str, request: Request):
    try:
        ticket = await database["tickets"].find_one({"_id": ObjectId(id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid ticket id")

    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")

    ticket["_id"] = str(ticket["_id"])
    farmers = ticket.get("farmers_photos", []) or []
    farms = ticket.get("farm_photos", []) or []

    base_url = str(request.base_url).rstrip("/")

    def to_public(p):
        if not isinstance(p, str):
            return p
        if p.startswith("http://") or p.startswith("https://"):
            return p
        return f"{base_url}/uploads/{os.path.basename(p)}"

    ticket["farmers_photos"] = [to_public(p) for p in farmers]
    ticket["farm_photos"] = [to_public(p) for p in farms]

    return TicketInDB(**ticket)
