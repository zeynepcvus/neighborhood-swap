from sqlalchemy import Column, Integer, String, DateTime, Boolean
from datetime import datetime, timezone
from mahalle_takas_backend.database import Base
from sqlalchemy.orm import relationship

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    first_name = Column(String(100), nullable=True)
    last_name = Column(String(100), nullable=True)
    city = Column(String(100), nullable=True)
    district = Column(String(100), nullable=True)
    neighborhood = Column(String(150), nullable=True)
    is_admin = Column(Boolean, default=False, nullable=False, server_default="0")
    is_active = Column(Boolean, default=True, nullable=False, server_default="1")
    # Kullanıcının sahip olduğu ürünler
    products = relationship("Product", back_populates="owner", cascade="all,delete")
