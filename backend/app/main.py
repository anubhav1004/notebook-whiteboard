"""Main FastAPI application."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .routers import solve

app = FastAPI(
    title="Notebook Whiteboard API",
    description="AI-first physics/math whiteboard that solves and animates step-by-step solutions",
    version="1.0.0"
)

# Configure CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(solve.router, prefix="/api", tags=["solve"])


@app.get("/")
async def root():
    """Root endpoint."""
    return {
        "name": "Notebook Whiteboard API",
        "version": "1.0.0",
        "status": "running"
    }


@app.get("/health")
async def health():
    """Health check endpoint."""
    return {"status": "healthy"}
