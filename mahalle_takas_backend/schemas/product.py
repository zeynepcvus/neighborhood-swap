from typing import Optional, List, Any
from datetime import datetime
from pydantic import BaseModel, Field, field_validator
from mahalle_takas_backend.core.constants import ALLOWED_CATEGORIES


# 1) Ortak alanlar
class ProductBase(BaseModel):
    title: str = Field(..., min_length=2, max_length=150)   # title yazmak zorunlu (... zorunlu demektir)
    description: Optional[str] = None                       # Opsiyonel
    category: str = Field(..., description="Must be one of ALLOWED_CATEGORIES")

    # Kategori doğrulaması (Listede yoksa 422 hatası verilir)
    @field_validator("category")
    @classmethod
    def validate_category(cls,v):   #cls--> sınıfın kendisi, v--> kategori
        if v not in ALLOWED_CATEGORIES:
            raise ValueError(f"Invalid category. Allowed: {', '.join(ALLOWED_CATEGORIES)}")
        return v


# 2) Ürün oluştururken kullanılacak şema
class ProductCreate(ProductBase):
    city: Optional[str] = None
    district: Optional[str] = None
    neighborhood: Optional[str] = None


# 3) Ürün güncellerken: her şey opsiyonel (kullanıcı sadece değiştirmek istediğini yollar)
class ProductUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=2, max_length=150)
    description: Optional[str] = None
    category: Optional[str] = None


# 4) API'den dışarı dönecek alanlar
class ProductOut(ProductBase):
    id: int
    owner_id: int
    image_url: Optional[str] = None
    ai_suggested_category: Optional[str] = None
    is_swapped: bool = False
    extra_image_urls: List[str] = []
    city: Optional[str] = None
    district: Optional[str] = None
    neighborhood: Optional[str] = None
    location_display: Optional[str] = None
    created_at: Optional[datetime] = None
    class Config:
        from_attributes = True


class NearbyResponse(BaseModel):
    exact_matches: List[ProductOut]
    nearby_matches: List[ProductOut]
    search_level: str  # "neighborhood" | "district" | "city" | "all"
