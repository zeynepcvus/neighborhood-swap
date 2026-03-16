from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from sqlalchemy import text, create_engine

# Database URL. İleride PostgreSQL'e geçilecek.
DATABASE_URL = "sqlite:///./mahalle_takas.db"

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)

Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def run_migrations(engine):
    with engine.connect() as conn:
        # Add is_swapped to products if not exists
        try:
            conn.execute(text("ALTER TABLE products ADD COLUMN is_swapped BOOLEAN DEFAULT 0"))
            conn.commit()
        except Exception:
            pass  # Column already exists
        # Add extra_images to products if not exists
        try:
            conn.execute(text("ALTER TABLE products ADD COLUMN extra_images TEXT"))
            conn.commit()
        except Exception:
            pass  # Column already exists


def ensure_sqlite_indexes():
    # Sadece SQLite ise çalıştır
    if engine.dialect.name != "sqlite":
        return
    with engine.begin() as conn:
        conn.exec_driver_sql("""
        CREATE UNIQUE INDEX IF NOT EXISTS uq_pending_offer_combo
        ON "SwapOffer"(requester_id, receiver_id, offered_product_id, requested_product_id)
        WHERE status = 'pending';
        """)

# dosyanın sonunda (engine oluşturulduktan sonra)
ensure_sqlite_indexes()
run_migrations(engine)
