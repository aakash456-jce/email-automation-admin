from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException

from routers import auth, templates, users, roles, logs, config, monitor

app = FastAPI(
    title="Email Automation Admin API",
    description="FastAPI Backend for Email Automation Admin",
    version="1.0.0"
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "http://192.168.1.2:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Custom Exception Handlers to match Express response format
@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request, exc):
    return JSONResponse(
        status_code=exc.status_code,
        content={"success": False, "message": str(exc.detail), "errors": []},
    )

@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request, exc):
    errors = [{"field": str(err["loc"][-1]), "msg": err["msg"]} for err in exc.errors()]
    return JSONResponse(
        status_code=400,
        content={"success": False, "message": "Validation Error", "errors": errors},
    )

@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    return JSONResponse(
        status_code=500,
        content={"success": False, "message": "Internal Server Error", "errors": [str(exc)]},
    )

# Include Routers
app.include_router(auth.router)
app.include_router(templates.router)
app.include_router(users.router)
app.include_router(roles.router)
app.include_router(logs.router)
app.include_router(config.router)
app.include_router(monitor.router)

@app.get("/api/ping")
def ping():
    return {"success": True, "message": "Server is running (FastAPI)"}
