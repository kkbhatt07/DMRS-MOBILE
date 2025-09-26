# farmer-relief/backend/middleware/CurrentUser.py
from fastapi import Request
import bson
from config.db import get_users_collection

users_coll = get_users_collection()

async def get_current_user_from_request(request: Request):
    """
    Example helper: read user id from header or cookie and fetch user.
    Adapt to your auth method (JWT, session cookie, etc).
    """
    # Example: header "X-User-Id". Replace with your auth mechanism.
    user_id = request.headers.get("X-User-Id")
    if not user_id:
        return None
    try:
        _id = bson.ObjectId(user_id)
    except Exception:
        return None
    user = await users_coll.find_one({"_id": _id})
    if user:
        user.pop("password", None)
    return user
