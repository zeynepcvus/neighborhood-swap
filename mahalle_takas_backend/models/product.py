from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, Text, func, Boolean
from sqlalchemy.orm import relationship
from mahalle_takas_backend.database import Base
import json


class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    owner_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    title= Column(String(150), index=True, nullable=False)      #Başlığa göre aramalar daha hızlı ve başlık boş olamaz
    description = Column(Text, nullable=True)                   #nullable=true ile description boş olabilir
    category = Column(String(80), nullable=False, index=True)
    ai_suggested_category = Column(String(80), nullable=True, index=True)    #AI önerisi (opsiyonel)
    image_filename = Column(String(255), nullable=True)     # Yüklenen resmin dosya adı (opsiyonel; /static/images altında tutulacak)
    is_swapped = Column(Boolean, default=False, nullable=True)   # Takas edildi mi?
    extra_images = Column(Text, nullable=True)               # JSON array of extra image filenames
    city = Column(String(100), nullable=True)
    district = Column(String(100), nullable=True)
    neighborhood = Column(String(150), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    owner = relationship("User", back_populates="products")

    @property
    def image_url(self) -> str | None:
        if self.image_filename:
            return f"/static/images/{self.image_filename}"
        return None

    @property
    def extra_image_urls(self) -> list:
        if not self.extra_images:
            return []
        try:
            filenames = json.loads(self.extra_images)
            return [f"/static/images/{fn}" for fn in filenames]
        except Exception:
            return []

    @property
    def location_display(self) -> str | None:
        parts = [p for p in [self.district, self.neighborhood] if p]
        if parts:
            return " / ".join(parts)
        return self.city or None
