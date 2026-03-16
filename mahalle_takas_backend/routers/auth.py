from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from mahalle_takas_backend.schemas.user import UserCreate, UserOut, UserUpdate, UserResponse
from mahalle_takas_backend.schemas.auth import LoginRequest
from mahalle_takas_backend.crud.user import get_user_by_email, create_user, update_user
from mahalle_takas_backend.database import get_db
from mahalle_takas_backend.core.security import verify_password
from mahalle_takas_backend.core.jwt import create_access_token
from mahalle_takas_backend.models.user import User
from mahalle_takas_backend.dependencies.auth import get_current_user

router = APIRouter(prefix="/auth", tags=["Auth"])

@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(user: UserCreate, db: Session = Depends(get_db)):
    existing_user = get_user_by_email(db, user.email)
    if existing_user:
        raise HTTPException(status_code=400, detail="Bu e-posta ile zaten kayıtlı bir kullanıcı var.")
    new_user = create_user(db, user)
    return new_user

@router.post("/login")
def login(user: LoginRequest, db: Session = Depends(get_db)):
    db_user = get_user_by_email(db, user.email)
    if not db_user:
        raise HTTPException(status_code=400, detail="Kullanıcı bulunamadı")
    if not verify_password(user.password, db_user.hashed_password):
        raise HTTPException(status_code=400, detail="Şifre hatalı")
    if not db_user.is_active:
        raise HTTPException(status_code=403, detail="Hesabınız engellenmiştir. Lütfen yönetici ile iletişime geçin.")
    access_token = create_access_token(data={"sub": db_user.email})
    return {"access_token": access_token, "token_type": "bearer"}

@router.get("/me", response_model=UserResponse)
def read_users_me(current_user: User = Depends(get_current_user)):
    return current_user

@router.put("/me", response_model=UserResponse)
def update_me(data: UserUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return update_user(db, current_user, data)
