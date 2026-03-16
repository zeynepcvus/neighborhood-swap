from sqlalchemy.orm import Session
from mahalle_takas_backend.models.user import User
from mahalle_takas_backend.schemas.user import UserCreate, UserUpdate
from mahalle_takas_backend.core.security import hash_password

def create_user(db: Session, user: UserCreate) -> User:
    hashed_pw = hash_password(user.password)
    db_user = User(
        email=user.email,
        hashed_password=hashed_pw,
        first_name=user.first_name,
        last_name=user.last_name,
        city=user.city,
        district=user.district,
        neighborhood=user.neighborhood,
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

def get_user_by_email(db: Session, email: str) -> User | None:
    return db.query(User).filter(User.email == email).first()

def update_user(db: Session, user: User, data: UserUpdate) -> User:
    if data.first_name is not None:
        user.first_name = data.first_name
    if data.last_name is not None:
        user.last_name = data.last_name
    if data.city is not None:
        user.city = data.city
    if data.district is not None:
        user.district = data.district
    if data.neighborhood is not None:
        user.neighborhood = data.neighborhood
    db.commit()
    db.refresh(user)
    return user
