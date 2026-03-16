from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from mahalle_takas_backend.database import get_db
from mahalle_takas_backend.models.user import User
from mahalle_takas_backend.models.product import Product
from mahalle_takas_backend.models.swap_offer import SwapOffer

router = APIRouter(tags=["stats"])


@router.get("/stats")
def public_stats(db: Session = Depends(get_db)):
    total_users = db.query(func.count(User.id)).scalar()
    total_products = db.query(func.count(Product.id)).scalar()
    completed_swaps = db.query(func.count(SwapOffer.id)).filter(SwapOffer.status == "accepted").scalar()
    return {
        "total_users": total_users,
        "total_products": total_products,
        "completed_swaps": completed_swaps,
    }
