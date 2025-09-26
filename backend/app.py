from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles  # 👈 for serving uploaded images
from routes.AuthRoutes import router as AuthRouter
from routes.TicketRoute import router as TicketRouter
# If ApprovedRejectedClaims.py defines `decision_router`
from routes.ApprovedRejectedClaims import decision_router as DecisionRouter
from routes.Users import router as UsersRouter
from fastapi.staticfiles import StaticFiles
# from routes.Survey import router as SurveyRouter

# OR if it defines `decisionRouter`
# from routes.ApprovedRejectedClaims import decisionRouter as DecisionRouter


from routes import Claims


from config.db import database  # 👈 for Mongo connection

app = FastAPI(title="Farmer Relief API", version="1.0.0")

origins = [
    "http://localhost:8081",
    "http://localhost:8082",
    "http://127.0.0.1:8082",
    "http://localhost:19006",
    "http://localhost:3000",
    "*"  # allow all (dev only, remove in prod!)
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 👇 Serve images from /uploads path
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# routes
app.include_router(AuthRouter)
app.include_router(TicketRouter)
app.include_router(Claims.router)
app.include_router(DecisionRouter)  
app.include_router(UsersRouter)
# app.include_router(SurveyRouter)


@app.on_event("startup")
async def startup_db_client():
    # Check Mongo connection
    print(f"✅ MongoDB connected to DB: {database.name}")


@app.on_event("shutdown")
async def shutdown_db_client():
    print("❌ MongoDB disconnected")


@app.get("/", status_code=200, tags=["Main"])
async def root():
    return {"message": "Hello World"}
