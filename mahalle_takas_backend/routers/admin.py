from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional
from pydantic import BaseModel

from mahalle_takas_backend.database import get_db
from mahalle_takas_backend.dependencies.auth import get_current_user
from mahalle_takas_backend.models.user import User
from mahalle_takas_backend.models.product import Product
from mahalle_takas_backend.models.swap_offer import SwapOffer
from mahalle_takas_backend.models.message import Message
from mahalle_takas_backend.crud.product import delete_product, get_product_by_id

router = APIRouter(prefix="/admin", tags=["admin"])


def require_admin(current_user: User = Depends(get_current_user)):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin yetkisi gerekli")
    return current_user


# ── Stats ──────────────────────────────────────────────────────────────────────
@router.get("/stats")
def get_stats(db: Session = Depends(get_db), _: User = Depends(require_admin)):
    total_users = db.query(func.count(User.id)).scalar()
    total_products = db.query(func.count(Product.id)).scalar()
    total_offers = db.query(func.count(SwapOffer.id)).scalar()
    completed_swaps = db.query(func.count(SwapOffer.id)).filter(SwapOffer.status == "accepted").scalar()
    total_messages = db.query(func.count(Message.id)).scalar()

    recent_users = db.query(User).order_by(User.created_at.desc()).limit(5).all()
    recent_products = db.query(Product).order_by(Product.id.desc()).limit(5).all()

    return {
        "total_users": total_users,
        "total_products": total_products,
        "total_offers": total_offers,
        "completed_swaps": completed_swaps,
        "total_messages": total_messages,
        "recent_users": [
            {
                "id": u.id,
                "email": u.email,
                "first_name": u.first_name,
                "last_name": u.last_name,
                "created_at": str(u.created_at),
                "is_active": u.is_active,
            }
            for u in recent_users
        ],
        "recent_products": [
            {
                "id": p.id,
                "title": p.title,
                "category": p.category,
                "owner_id": p.owner_id,
                "is_swapped": p.is_swapped,
            }
            for p in recent_products
        ],
    }


# ── Users ──────────────────────────────────────────────────────────────────────
@router.get("/users")
def list_users(db: Session = Depends(get_db), _: User = Depends(require_admin)):
    users = db.query(User).order_by(User.created_at.desc()).all()
    return [
        {
            "id": u.id,
            "email": u.email,
            "first_name": u.first_name,
            "last_name": u.last_name,
            "city": u.city,
            "district": u.district,
            "created_at": str(u.created_at),
            "is_admin": u.is_admin,
            "is_active": u.is_active,
            "product_count": db.query(func.count(Product.id)).filter(Product.owner_id == u.id).scalar(),
        }
        for u in users
    ]


@router.get("/users/{user_id}")
def get_user_detail(user_id: int, db: Session = Depends(get_db), _: User = Depends(require_admin)):
    u = db.get(User, user_id)
    if not u:
        raise HTTPException(status_code=404, detail="Kullanıcı bulunamadı")
    product_count = db.query(func.count(Product.id)).filter(Product.owner_id == u.id).scalar()
    offer_count = db.query(func.count(SwapOffer.id)).filter(
        (SwapOffer.requester_id == u.id) | (SwapOffer.receiver_id == u.id)
    ).scalar()
    return {
        "id": u.id,
        "email": u.email,
        "first_name": u.first_name,
        "last_name": u.last_name,
        "city": u.city,
        "district": u.district,
        "neighborhood": u.neighborhood,
        "created_at": str(u.created_at),
        "is_admin": u.is_admin,
        "is_active": u.is_active,
        "product_count": product_count,
        "offer_count": offer_count,
    }


class UserPatch(BaseModel):
    is_active: Optional[bool] = None


@router.patch("/users/{user_id}")
def patch_user(
    user_id: int,
    data: UserPatch,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    u = db.get(User, user_id)
    if not u:
        raise HTTPException(status_code=404, detail="Kullanıcı bulunamadı")
    if u.id == admin.id:
        raise HTTPException(status_code=400, detail="Kendi hesabınızı engelleyemezsiniz")
    if data.is_active is not None:
        u.is_active = data.is_active
    db.commit()
    db.refresh(u)
    return {"id": u.id, "is_active": u.is_active}


@router.delete("/users/{user_id}", status_code=204)
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    u = db.get(User, user_id)
    if not u:
        raise HTTPException(status_code=404, detail="Kullanıcı bulunamadı")
    if u.id == admin.id:
        raise HTTPException(status_code=400, detail="Kendi hesabınızı silemezsiniz")
    db.delete(u)
    db.commit()


# ── Products ──────────────────────────────────────────────────────────────────
@router.get("/products")
def list_all_products(db: Session = Depends(get_db), _: User = Depends(require_admin)):
    products = db.query(Product).order_by(Product.id.desc()).all()
    result = []
    for p in products:
        owner = db.get(User, p.owner_id)
        result.append({
            "id": p.id,
            "title": p.title,
            "category": p.category,
            "description": p.description,
            "image_url": p.image_url,
            "is_swapped": p.is_swapped,
            "owner_id": p.owner_id,
            "owner_email": owner.email if owner else None,
            "city": p.city,
            "district": p.district,
            "neighborhood": p.neighborhood,
            "created_at": str(p.created_at) if p.created_at else None,
        })
    return result


class ProductUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None


@router.put("/products/{product_id}")
def admin_update_product(
    product_id: int,
    data: ProductUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    p = db.get(Product, product_id)
    if not p:
        raise HTTPException(status_code=404, detail="Ürün bulunamadı")
    if data.title is not None:
        p.title = data.title
    if data.description is not None:
        p.description = data.description
    if data.category is not None:
        p.category = data.category
    db.commit()
    db.refresh(p)
    return {"id": p.id, "title": p.title, "category": p.category}


@router.delete("/products/{product_id}", status_code=204)
def admin_delete_product(
    product_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    product = get_product_by_id(db, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Ürün bulunamadı")
    delete_product(db, product)


# ── Offers ────────────────────────────────────────────────────────────────────
@router.get("/offers")
def list_all_offers(db: Session = Depends(get_db), _: User = Depends(require_admin)):
    offers = db.query(SwapOffer).order_by(SwapOffer.id.desc()).all()
    return [
        {
            "id": o.id,
            "offered_product_id": o.offered_product_id,
            "requested_product_id": o.requested_product_id,
            "requester_id": o.requester_id,
            "receiver_id": o.receiver_id,
            "status": o.status,
            "created_at": str(o.created_at),
        }
        for o in offers
    ]


@router.delete("/offers/{offer_id}", status_code=204)
def admin_delete_offer(
    offer_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    offer = db.get(SwapOffer, offer_id)
    if not offer:
        raise HTTPException(status_code=404, detail="Teklif bulunamadı")
    db.delete(offer)
    db.commit()
