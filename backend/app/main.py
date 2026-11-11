from fastapi import APIRouter, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

from app.routers import auth

from app.routers import restaurants

from app.routers import journal  

app = FastAPI(title="Hot Food Near You API")
api = APIRouter(prefix="/api/v1")

@api.get("/health")
def health():
    return {"status": "ok"}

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
