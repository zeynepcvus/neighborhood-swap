from typing import Optional
from pydantic import BaseModel, Field, field_validator, model_validator, ConfigDict
from mahalle_takas_backend.models.swap_offer import OfferStatus
from datetime import datetime

class SwapOfferCreate(BaseModel):
    requested_product_id: int = Field(gt=0)
    offered_product_id: int = Field(gt=0)

    @model_validator(mode="after")
    def validate_ids(self):
        # Aynı ürünü kendine teklif etmeyi önle
        if self.requested_product_id == self.offered_product_id:
            raise ValueError("requested_product_id ve offered_product_id farklı olmalı.")
        return self


class SwapOfferOut(BaseModel):
    id: int
    requester_id: int
    receiver_id: int
    requested_product_id: int
    offered_product_id: int
    status: OfferStatus
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class SwapOfferUpdate(BaseModel):
    status: OfferStatus

    @field_validator("status")
    @classmethod
    def only_accept_or_reject(cls, v: OfferStatus):
        if v == OfferStatus.pending:
            raise ValueError("Status yalnızca 'accepted' veya 'rejected' olabilir.")
        return v
