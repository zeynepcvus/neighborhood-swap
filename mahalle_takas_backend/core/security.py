from passlib.context import CryptContext

# Şifreleme ayarları
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Kullanıcının girdiği şifreyi hash'ler
def hash_password(password: str) -> str:
    return pwd_context.hash(password)       #Şifre asla düz metin olarak saklanmaz

# Kullanıcının girdiği şifre ile veritabanındaki hash'i karşılaştırır
def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

