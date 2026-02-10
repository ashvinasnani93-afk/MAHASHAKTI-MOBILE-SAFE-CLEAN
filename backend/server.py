"""
MAHASHAKTI MARKET PRO - LOCAL BACKEND
NOTE: This is a minimal FastAPI backend for local development.

ARCHITECTURE DIRECTIVE:
- ALL signal intelligence, search, and core features are on the Railway Node.js backend.
- This local backend is ONLY for auxiliary local functions (if any).
- DO NOT add proxy endpoints or duplicate Railway backend logic here.
- Single Backend Architecture: Railway Node.js is the single source of truth.
"""

from fastapi import FastAPI, APIRouter
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection (if needed for local features)
mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
db_name = os.environ.get('DB_NAME', 'mahashakti')
client = AsyncIOMotorClient(mongo_url)
db = client[db_name]

# Create the main app
app = FastAPI(title="Mahashakti Market Pro - Local Backend")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ==========================================
# HEALTH CHECK
# ==========================================
@api_router.get("/")
async def root():
    return {
        "message": "Mahashakti Local Backend",
        "note": "Main features are on Railway Node.js backend",
        "railway_url": "https://mahshakti-market-pro-production.up.railway.app"
    }

@api_router.get("/health")
async def health_check():
    return {"status": "ok", "backend": "local"}

# Include the router
app.include_router(api_router)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_event():
    client.close()
