from typing import List
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session

from mahalle_takas_backend.database import get_db
from mahalle_takas_backend.dependencies.auth import get_current_user
from mahalle_takas_backend.models.user import User
from mahalle_takas_backend.crud.swap_offer import cancel_swap_offer

from mahalle_takas_backend.models.notification import Notification
from mahalle_takas_backend.schemas.swap_offer import (
    SwapOfferCreate,
    SwapOfferOut,
    SwapOfferUpdate,
)
from mahalle_takas_backend.crud.swap_offer import (
    create_swap_offer,
    get_incoming_offers,
    get_outgoing_offers,
    update_swap_offer_status,
    get_swap_offer_by_id,
)

router = APIRouter(prefix="/offers", tags=["Offers"])


# 1) Teklif Oluştur
@router.post("/", response_model=SwapOfferOut, status_code=status.HTTP_201_CREATED)
def create_offer_endpoint(
    payload: SwapOfferCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        offer = create_swap_offer(
            db=db,
            requester_id=current_user.id,
            requested_product_id=payload.requested_product_id,
            offered_product_id=payload.offered_product_id,
        )
        # Bildirim: Alıcıya yeni teklif bildirimi gönder
        db.add(Notification(
            user_id=offer.receiver_id,
            type="new_offer",
            message=f"{current_user.email} size yeni bir takas teklifi gönderdi.",
            related_id=offer.id,
        ))
        db.commit()
        return offer
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


# 2 ) Bana  gelen teklifler (receiver = current_user)
@router.get("/incoming", response_model=List[SwapOfferOut])
def list_incoming_offers_endpoint(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    offers = get_incoming_offers(db, current_user.id)
    return offers


# 3) Benim yaptığım teklifler (requster = current_user)
@router.get("/outgoing", response_model=List[SwapOfferOut])
def list_outgoing_offers_endpoint(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    offers = get_outgoing_offers(db, current_user.id)
    return offers


# (Opsiyonel) Teklif detayı
@router.get("/{offer_id}", response_model=SwapOfferOut)
def get_offer_detail_endpoint(
    offer_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    offer = get_swap_offer_by_id(db, offer_id)
    if offer is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Teklif bulunamadı")
    # İlgisi olmayan kişi görmesin (ya requester ya receiver olmalı)
    if offer.requester_id != current_user.id and offer.receiver_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Yetkiniz yok")
    return offer


# 4) Kabul/Reddet
@router.patch("/{offer_id}", response_model=SwapOfferOut)
def decide_offer_endpoint(
    offer_id: int,
    payload: SwapOfferUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        offer = update_swap_offer_status(
            db=db,
            offer_id=offer_id,
            actor_user_id=current_user.id,
            new_status=payload.status,
        )
        # Bildirim: Teklifi yapana kabul/ret bildirimi gönder
        if payload.status == "accepted":
            msg = "Takas teklifiniz kabul edildi!"
            notif_type = "offer_accepted"
        else:
            msg = "Takas teklifiniz reddedildi."
            notif_type = "offer_rejected"
        db.add(Notification(
            user_id=offer.requester_id,
            type=notif_type,
            message=msg,
            related_id=offer.id,
        ))
        db.commit()
        return offer
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


# Cancel
@router.post("/{offer_id}/cancel", response_model=SwapOfferOut)
def cancel_offer_endpoint(
    offer_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return cancel_swap_offer(db, offer_id, current_user.id)
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


# Limits
@router.get("/incoming", response_model=List[SwapOfferOut])
def list_incoming_offers(
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_incoming_offers(db, user_id=current_user.id, limit=limit, offset=offset)

@router.get("/outgoing", response_model=List[SwapOfferOut])
def list_outgoing_offers(
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_outgoing_offers(db, user_id=current_user.id, limit=limit, offset=offset)