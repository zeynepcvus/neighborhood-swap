from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import and_, desc
from mahalle_takas_backend.models.swap_offer import SwapOffer, OfferStatus
from mahalle_takas_backend.models.product import Product
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from sqlalchemy import and_, desc, or_


from mahalle_takas_backend.database import get_db
from mahalle_takas_backend.schemas.swap_offer import SwapOfferCreate
from mahalle_takas_backend.models.user import User
from mahalle_takas_backend.dependencies.auth import get_current_user

def get_swap_offer_by_id(db: Session, offer_id: int) -> Optional[SwapOffer]:
    return db.get(SwapOffer, offer_id)

def get_product_by_id(db: Session, product_id: int) -> Optional[Product]:
    return db.get(Product, product_id)



# CREATE
def create_swap_offer(
    db: Session,
    requester_id: int,
    requested_product_id: int,
    offered_product_id: int,
) -> SwapOffer:

    # 1) Ürünleri getir
    offered = get_product_by_id(db, offered_product_id)
    requested = get_product_by_id(db, requested_product_id)
    if offered is None or requested is None:
        raise ValueError("Ürün(ler) bulunamadı.")

    # 2) Teklif ettiğin ürünler sana ait olmalı
    if offered.owner_id != requester_id:
        raise PermissionError("Teklif edilen ürün size ait değil.")

    # 3) Karşı ürünü kendine teklif edemezsin
    if requested.owner_id == requester_id:
        raise PermissionError("Kendi ürününüze teklif yapamazsınız.")

    # 4) Aynı kombinasyonda bekleyen teklif var mı?
    exists = (
        db.query(SwapOffer)
        .filter(
            and_(
                SwapOffer.requester_id == requester_id,
                SwapOffer.receiver_id == requested.owner_id,
                SwapOffer.offered_product_id == offered_product_id,
                SwapOffer.requested_product_id == requested_product_id,     # aynı kullanıcı aynı offered + requested çiftiyle ikinci pending teklifi açamaz
                SwapOffer.status == OfferStatus.pending,
            )
        )
        .first()

    )
    if exists:
        raise ValueError("Aynı kombinasyonda bekleyen bir teklif zaten var.")

    # 5) Receiver: karşı ürünün sahibi
    receiver_id = requested.owner_id

    # 6) Kayıt oluştur
    offer = SwapOffer(
        requester_id = requester_id,
        receiver_id = receiver_id,
        requested_product_id=requested_product_id,
        offered_product_id=offered_product_id,
        status=OfferStatus.pending,
    )
    db.add(offer)
    # --- EKLENDİ: commit'i try/except ile sar ---
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise ValueError("Aynı kombinasyonda bekleyen bir teklif zaten var.")
    # --- EKLENDİ SONU ---
    db.refresh(offer)
    return offer



#LIST
def get_incoming_offers(db: Session, user_id: int) -> List[SwapOffer]:
    return (
        db.query(SwapOffer)
        .filter(SwapOffer.receiver_id == user_id)
        .order_by(desc(SwapOffer.created_at))
        .all()
)

def get_outgoing_offers(db: Session, user_id: int) -> List[SwapOffer]:
    return (
        db.query(SwapOffer)
        .filter(SwapOffer.requester_id == user_id)
        .order_by(desc(SwapOffer.created_at))
        .all()
    )



# UPDATE: teklifi kabul et/reddet
def update_swap_offer_status(
    db: Session,
    offer_id: int,
    actor_user_id: int,
    new_status: OfferStatus,
) -> SwapOffer:
    """
    Kurallar:
    - Sadece receiver güncelleyebilir.
    - Sadece pending -> accepted/rejected geçişi var.
    """
    offer = db.get(SwapOffer, offer_id)
    if offer is None:
        raise ValueError("Teklif bulunamadı.")

    # Yetki: sadece alıcı karar verebilir
    if offer.receiver_id != actor_user_id:
        raise PermissionError("Bu teklif üzerinde işlem yapma yetkiniz yok.")

    # Zaten sonuçlanmışsa tekrar oynanamaz
    if offer.status != OfferStatus.pending:
        raise ValueError("Bu teklif zaten sonuçlanmış.")

    # Sadece accepted / rejected'e izin ver
    if new_status not in (OfferStatus.accepted, OfferStatus.rejected):
        raise ValueError("Geçersiz durum. Sadece accepted/rejected olabilir.")

    offer.status = new_status
    db.add(offer)

    # Eğer kabul edildiyse, bu iki ürünü içeren diğer tüm pending teklifleri reddet
    if new_status == OfferStatus.accepted:
        involved_ids = [offer.offered_product_id, offer.requested_product_id]
        (db.query(SwapOffer)
         .filter(
            SwapOffer.id != offer.id,
            SwapOffer.status == OfferStatus.pending,
            or_(
                SwapOffer.offered_product_id.in_(involved_ids),
                SwapOffer.requested_product_id.in_(involved_ids),
            ),
        )
         .update({SwapOffer.status: OfferStatus.rejected}, synchronize_session=False)
         )
        # Mark both products as swapped
        offered_product = get_product_by_id(db, offer.offered_product_id)
        requested_product = get_product_by_id(db, offer.requested_product_id)
        if offered_product:
            offered_product.is_swapped = True
            db.add(offered_product)
        if requested_product:
            requested_product.is_swapped = True
            db.add(requested_product)

    db.commit()
    db.refresh(offer)
    return offer



#DELETE
def delete_swap_offer(db: Session, offer: SwapOffer) -> None:
    db.delete(offer)
    db.commit()


#CANCEL
def cancel_swap_offer(db: Session, offer_id: int, actor_user_id: int) -> SwapOffer:
    offer = db.query(SwapOffer).filter(SwapOffer.id == offer_id).first()
    if offer is None:
        raise ValueError("Teklif bulunamadı.")
    if offer.status != OfferStatus.pending:
        raise ValueError("Bu teklif zaten sonuçlanmış.")
    if offer.requester_id != actor_user_id:
        raise PermissionError("Sadece teklifi yapan kullanıcı iptal edebilir.")
    offer.status = OfferStatus.rejected
    db.add(offer)
    db.commit()
    db.refresh(offer)
    return offer

#LIMITS
def get_incoming_offers(db: Session, user_id: int, limit: int = 20, offset: int = 0) -> List[SwapOffer]:
    return (db.query(SwapOffer)
              .filter(SwapOffer.receiver_id == user_id)
              .order_by(SwapOffer.created_at.desc())
              .limit(limit)
              .offset(offset)
              .all())

def get_outgoing_offers(db: Session, user_id: int, limit: int = 20, offset: int = 0) -> List[SwapOffer]:
    return (db.query(SwapOffer)
              .filter(SwapOffer.requester_id == user_id)
              .order_by(SwapOffer.created_at.desc())
              .limit(limit)
              .offset(offset)
              .all())