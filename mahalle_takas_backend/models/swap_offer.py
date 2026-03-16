from sqlalchemy import Column, Integer, ForeignKey, String, DateTime, Enum
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
import enum
from mahalle_takas_backend.database import Base


class OfferStatus(str, enum.Enum):
    pending = "pending"
    accepted = "accepted"
    rejected = "rejected"

class SwapOffer(Base):
    __tablename__ = "SwapOffer"

    id = Column(Integer, primary_key=True, index=True)
    requester_id  = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)                     # Teklifi yapan kullanıcı
    receiver_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)                       # Teklif alan kullanıcı
    requested_product_id = Column(Integer, ForeignKey("products.id"), index=True, nullable=False)           # Teklif yapılan ürün
    offered_product_id = Column(Integer, ForeignKey("products.id"), index=True, nullable=False)             # Teklif edilen ürün
    status = Column(Enum(OfferStatus), default=OfferStatus.pending)                                         # Teklif durumu
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))                               # Teklif oluşturulma zamanı

    # İlişkiler (opsiyonel)
    requester = relationship("User", foreign_keys=[requester_id])
    receiver = relationship("User", foreign_keys=[receiver_id])
    requested_product = relationship("Product", foreign_keys=[requested_product_id])
    offered_product = relationship("Product", foreign_keys=[offered_product_id])

