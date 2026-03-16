from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from sqlalchemy.orm import Session
from mahalle_takas_backend.database import get_db
from mahalle_takas_backend.models.user import User
from mahalle_takas_backend.crud.user import get_user_by_email
from mahalle_takas_backend.core.jwt import SECRET_KEY, ALGORITHM

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")  # login endpoint'i

print("🔐 Kullanılan SECRET_KEY:", SECRET_KEY)

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> User:   # O token'a sahip olan kullanıcı dönecek geriye
   credentials_exception = HTTPException(
       status_code=status.HTTP_401_UNAUTHORIZED,
       detail="Geçersiz kimlik doğrulama bilgisi",
       headers={"WWW-Authenticate": "Bearer"},
   )


   # Token decode
   try:
       payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])     # jwt.decode=token'ı çözüp içindeki bilgileri okur (örn: email)
       email: str = payload.get("sub")     # sub: "kime ait"
       if email is None:
           raise credentials_exception
   except JWTError:
       raise credentials_exception     # token zaten bozuksa yine hata

   # DB'den kullanıcı bulma (token geçerli olabilir ama kullanıcı artık sistemde olmayabilir)
   user = get_user_by_email(db, email=email)

   if user is None:
       raise credentials_exception
   return user

