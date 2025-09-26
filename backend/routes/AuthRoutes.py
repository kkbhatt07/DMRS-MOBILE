# farmer-relief/backend/routes/AuthRoutes.py
from fastapi import APIRouter, Depends, HTTPException, status
from typing import Optional
import bson
from config.db import get_users_collection  # new helper import

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])

# convenience local reference
users_coll = get_users_collection()


@router.get("/me")
async def get_current_user(current_user_id: Optional[str] = None):
    """
    Example endpoint to return current user by id.
    Replace actual dependency for current_user_id as needed in your app.
    """
    if not current_user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated"
        )

    try:
        _id = bson.ObjectId(current_user_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid user id"
        )

    user = await users_coll.find_one({"_id": _id})
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    # optionally remove sensitive fields
    user.pop("password", None)
    return user


@router.post("/signup")
async def signup(user_payload: dict):
    """
    Minimal signup example. Adapt to your validation/schemas.
    """
    # Example: check existing by email or phone
    query = {}
    if "email" in user_payload:
        query["email"] = user_payload["email"]
    elif "mobileNo" in user_payload:
        query["mobileNo"] = user_payload["mobileNo"]

    if query:
        existing = await users_coll.find_one(query)
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="User already exists"
            )

    res = await users_coll.insert_one(user_payload)
    inserted = await users_coll.find_one({"_id": res.inserted_id})
    inserted.pop("password", None)
    return {"insertedId": str(res.inserted_id), "user": inserted}


# 👇 NEW LOGIN ROUTE
@router.post("/login", status_code=status.HTTP_200_OK)
async def login(payload: dict):
    """
    Simple login endpoint that accepts JSON with 'farmer_id' and 'password'.
    It searches the users collection by farmer_id and compares password.
    Returns user data without password on success.
    """
    farmer_id = payload.get("farmer_id")
    password = payload.get("password")

    if not farmer_id or not password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="farmer_id and password required"
        )

    # search by farmer_id
    user = await users_coll.find_one({"farmer_id": farmer_id})
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    if user.get("password") != password:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials"
        )

    user.pop("password", None)
    # convert _id to string if present
    if "_id" in user:
        user["_id"] = str(user["_id"])

    return {"message": "Login successful", "user": user}
