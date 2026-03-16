from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
import os
from starlette.middleware.cors import CORSMiddleware
from mahalle_takas_backend.models import user
from mahalle_takas_backend.models.message import Message  # Import so table gets created
from mahalle_takas_backend.models.notification import Notification  # Import so table gets created
from mahalle_takas_backend.database import Base, engine #engine veritabanı bağlantısını temsil eder
from mahalle_takas_backend.routers import auth
from fastapi.openapi.utils import get_openapi
from dotenv import load_dotenv
from mahalle_takas_backend.routers import product as product_router
from mahalle_takas_backend.routers import swap_offer
from mahalle_takas_backend.routers import admin
from mahalle_takas_backend.routers import message
from mahalle_takas_backend.routers import notification as notification_router
from mahalle_takas_backend.routers import stats as stats_router
from mahalle_takas_backend.routers import locations as locations_router
from sqlalchemy import text

load_dotenv()

# uvicorn mahalle_takas_backend.main:app --reload
app = FastAPI()

# Veritabanındaki tabloları oluştur
Base.metadata.create_all(bind=engine)

# Runtime migration: add new columns if they don't exist
def _run_migrations():
    with engine.connect() as conn:
        for table, col, typedef in [
            ("users", "first_name", "VARCHAR(100)"),
            ("users", "last_name", "VARCHAR(100)"),
            ("users", "city", "VARCHAR(100)"),
            ("users", "district", "VARCHAR(100)"),
            ("users", "neighborhood", "VARCHAR(150)"),
            ("users", "is_admin", "BOOLEAN NOT NULL DEFAULT 0"),
            ("users", "is_active", "BOOLEAN NOT NULL DEFAULT 1"),
            ("products", "city", "VARCHAR(100)"),
            ("products", "district", "VARCHAR(100)"),
            ("products", "neighborhood", "VARCHAR(150)"),
        ]:
            try:
                conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {col} {typedef}"))
                conn.commit()
            except Exception:
                pass  # column already exists

_run_migrations()


def _sync_admin_emails():
    """Mark users whose emails are in ADMIN_EMAILS env var as is_admin=True."""
    raw = os.getenv("ADMIN_EMAILS", "")
    admin_emails = [e.strip().lower() for e in raw.split(",") if e.strip()]
    if not admin_emails:
        return
    from sqlalchemy.orm import Session as _Session
    from mahalle_takas_backend.models.user import User as _User
    with _Session(engine) as session:
        users = session.query(_User).filter(
            _User.email.in_(admin_emails)
        ).all()
        for u in users:
            if not u.is_admin:
                u.is_admin = True
        # Also demote anyone no longer in the list
        ex_admins = session.query(_User).filter(
            _User.is_admin == True,
            ~_User.email.in_(admin_emails)
        ).all()
        for u in ex_admins:
            u.is_admin = False
        session.commit()

_sync_admin_emails()


# CORS - Frontend (Chrome/Web) için preflight (OPTIONS) izinleri
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost",
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1",
        "http://127.0.0.1:8000",
        "http://127.0.0.1:8080",
        "http://127.0.0.1:5500",
        "http://127.0.0.1:5173",
        "http://localhost:8000",
        "http://0.0.0.0:8000",
        "*",  # geliştirme için geniş izin (prod'da kapatın)
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Anasayfa
@app.get("/")       # Bu fonksiyonu / yoluna gelen GET isteklerine bağla (dekoratör)
def read_root():
    return {"message": "Mahalle Takas API'ye hoş geldiniz!"}

# auth router'ını ekle
app.include_router(auth.router)     # Uygulamaya auth adlı router'ı dahil et

# Swagger'da Bearer token kutusunu zorunlu göstermek için özel openapi şeması tanımı
def custom_openapi():
    if app.openapi_schema:
        return app.openapi_schema
    openapi_schema = get_openapi(
        title="Mahalle Takas",
        version="1.0.0",
        description="Mahalle Takas API Dokümantasyonu",
        routes=app.routes,
    )
    openapi_schema["components"]["securitySchemes"] = {
        "BearerAuth": {
            "type": "http",
            "scheme": "bearer",
            "bearerFormat": "JWT",
        }
    }
    for path in openapi_schema["paths"]:
        for method in openapi_schema["paths"][path]:
            if "security" not in openapi_schema["paths"][path][method]:
                openapi_schema["paths"][path][method]["security"] = [{"BearerAuth": []}]
    app.openapi_schema = openapi_schema
    return app.openapi_schema

app.openapi = custom_openapi

app.include_router(product_router.router)

app.include_router(swap_offer.router)

app.include_router(admin.router)

app.include_router(message.router)

app.include_router(notification_router.router)

app.include_router(stats_router.router)

app.include_router(locations_router.router)

# Serve uploaded images
os.makedirs(os.path.join("static", "images"), exist_ok=True)
app.mount("/static", StaticFiles(directory="static"), name="static")
