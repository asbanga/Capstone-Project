import logging
from contextlib import asynccontextmanager

from fastapi import APIRouter, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

from app.config import settings
from app.routers import auth, journal, restaurants
from app.services import google_places
from app.services.places_budget import budget


@asynccontextmanager
async def lifespan(_: FastAPI):
    # Make cheap Places modes impossible to miss in the server log.
    for line in google_places.mode_warnings():
        logging.getLogger("app").warning(line)
    yield


app = FastAPI(title="Hot Food Near You API", lifespan=lifespan)
api = APIRouter(prefix="/api/v1")

@api.get("/health")
def health():
    return {
        "status": "ok",
        "places_data_tier": settings.places_data_tier,
        "places_photos": settings.places_photos,
        **budget.status(),
    }

api.include_router(auth.router) 

api.include_router(restaurants.router)

api.include_router(journal.router)

app.include_router(api)

@app.exception_handler(HTTPException)
async def http_error(_: Request, exc: HTTPException):
    return JSONResponse({"error": str(exc.detail)}, status_code=exc.status_code)

@app.exception_handler(RequestValidationError)
async def validation_error(_: Request, exc: RequestValidationError):
    return JSONResponse({"error": "Invalid request"}, status_code=422)

@app.exception_handler(Exception)
async def unhandled_error(_: Request, exc: Exception):
    return JSONResponse({"error": "Internal server error"}, status_code=500)
