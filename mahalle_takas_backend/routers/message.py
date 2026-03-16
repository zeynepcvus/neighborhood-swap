from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from mahalle_takas_backend.database import get_db
from mahalle_takas_backend.dependencies.auth import get_current_user
from mahalle_takas_backend.models.user import User
from mahalle_takas_backend.models.message import Message
from mahalle_takas_backend.models.swap_offer import SwapOffer
from mahalle_takas_backend.models.notification import Notification

router = APIRouter(prefix="/messages", tags=["messages"])

class MessageCreate(BaseModel):
    swap_offer_id: int
    content: str

class MessageOut(BaseModel):
    id: int
    sender_id: int
    receiver_id: int
    swap_offer_id: int
    content: str
    is_read: bool
    created_at: str

    class Config:
        from_attributes = True

@router.get("/unread/count")
def unread_count(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    count = db.query(Message).filter(
        Message.receiver_id == current_user.id,
        Message.is_read == False
    ).count()
    return {"count": count}

@router.get("/conversations")
def get_conversations(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get list of accepted swap offers where user is involved (= conversations)"""
    offers = db.query(SwapOffer).filter(
        SwapOffer.status == "accepted",
        ((SwapOffer.requester_id == current_user.id) | (SwapOffer.receiver_id == current_user.id))
    ).order_by(SwapOffer.id.desc()).all()

    result = []
    for offer in offers:
        other_user_id = offer.receiver_id if offer.requester_id == current_user.id else offer.requester_id
        other_user = db.query(User).filter(User.id == other_user_id).first()
        name_parts = [p for p in [other_user.first_name if other_user else None, other_user.last_name if other_user else None] if p]
        other_user_name = " ".join(name_parts) if name_parts else None
        result.append({
            "id": offer.id,
            "requester_id": offer.requester_id,
            "receiver_id": offer.receiver_id,
            "offered_product_id": offer.offered_product_id,
            "requested_product_id": offer.requested_product_id,
            "status": offer.status.value if hasattr(offer.status, "value") else offer.status,
            "created_at": offer.created_at.isoformat() if offer.created_at else "",
            "other_user_email": other_user.email if other_user else f"Kullanıcı #{other_user_id}",
            "other_user_name": other_user_name,
        })
    return result

@router.get("/{swap_offer_id}")
def get_messages(swap_offer_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    offer = db.query(SwapOffer).filter(SwapOffer.id == swap_offer_id).first()
    if not offer:
        raise HTTPException(status_code=404, detail="Teklif bulunamadı")
    if current_user.id not in (offer.requester_id, offer.receiver_id):
        raise HTTPException(status_code=403, detail="Erişim reddedildi")
    # Mark as read
    db.query(Message).filter(
        Message.swap_offer_id == swap_offer_id,
        Message.receiver_id == current_user.id,
        Message.is_read == False
    ).update({"is_read": True})
    db.commit()
    messages = db.query(Message).filter(Message.swap_offer_id == swap_offer_id).order_by(Message.created_at).all()

    result = []
    sender_cache: dict = {}
    for msg in messages:
        if msg.sender_id not in sender_cache:
            sender = db.query(User).filter(User.id == msg.sender_id).first()
            sender_cache[msg.sender_id] = sender.email if sender else f"Kullanıcı #{msg.sender_id}"
        result.append({
            "id": msg.id,
            "sender_id": msg.sender_id,
            "receiver_id": msg.receiver_id,
            "swap_offer_id": msg.swap_offer_id,
            "content": msg.content,
            "is_read": msg.is_read,
            "created_at": msg.created_at.isoformat() if msg.created_at else "",
            "sender_email": sender_cache[msg.sender_id],
        })
    return result

@router.post("/{swap_offer_id}")
def send_message(swap_offer_id: int, body: MessageCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    offer = db.query(SwapOffer).filter(SwapOffer.id == swap_offer_id).first()
    if not offer:
        raise HTTPException(status_code=404, detail="Teklif bulunamadı")
    if offer.status != "accepted":
        raise HTTPException(status_code=400, detail="Sadece kabul edilmiş tekliflerde mesajlaşabilirsiniz")
    if current_user.id not in (offer.requester_id, offer.receiver_id):
        raise HTTPException(status_code=403, detail="Erişim reddedildi")
    receiver_id = offer.receiver_id if current_user.id == offer.requester_id else offer.requester_id
    msg = Message(
        sender_id=current_user.id,
        receiver_id=receiver_id,
        swap_offer_id=swap_offer_id,
        content=body.content
    )
    db.add(msg)
    # Bildirim: Alıcıya yeni mesaj bildirimi gönder
    db.add(Notification(
        user_id=receiver_id,
        type="new_message",
        message=f"{current_user.email} size yeni bir mesaj gönderdi.",
        related_id=swap_offer_id,
    ))
    db.commit()
    db.refresh(msg)
    return msg
