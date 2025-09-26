# farmer-relief/backend/config/db.py
import os
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

load_dotenv()

# Primary connection values (keep same env var names if already used)
MONGO_URI = os.getenv("MONGO_DB")
DB_NAME = os.getenv("DB_NAME", "farmer-relief")

# New env var to control which users collection to use.
# Falls back to 'users' for backward compatibility.
USERS_COLLECTION = os.getenv("USERS_COLLECTION", "users_v2")

# Create the client and DB handle
if not MONGO_URI:
    raise RuntimeError("MONGO_DB environment variable is not set")

client = AsyncIOMotorClient(MONGO_URI)
database = client[DB_NAME]

def get_collection(name: str):
    """
    Return a Motor collection handle for the given collection name.
    """
    return database[name]

def get_users_collection():
    """
    Return the users collection determined by USERS_COLLECTION env var.
    """
    return get_collection(USERS_COLLECTION)
