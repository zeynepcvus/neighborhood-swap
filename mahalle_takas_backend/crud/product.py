from typing import Optional, List
from sqlalchemy.orm import Session
from sqlalchemy import select, desc, asc
from mahalle_takas_backend.models.product import Product
from mahalle_takas_backend.models.user import User as UserModel
from mahalle_takas_backend.schemas.product import ProductCreate, ProductUpdate



# Yeni ürün oluştur
def create_product (
        db: Session,
        owner_id: int,
        data: ProductCreate,
        image_filename: Optional[str] = None,
        extra_images: Optional[str] = None,
) -> Product:

    obj = Product(
        owner_id=owner_id,
        title=data.title,
        description=data.description,
        category=data.category,
        image_filename=image_filename,
        extra_images=extra_images,
        city=data.city,
        district=data.district,
        neighborhood=data.neighborhood,
        is_swapped=False,
    )

    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj



# ID'ye göre ürün döndür
def get_product_by_id(db:Session, product_id: int) -> Optional[Product]:
    return db.get(Product, product_id)



# Tüm ürünleri döndür
def get_products(
    db: Session,
    *,                                  # Bütün parametreler sadece isimle verilmeli
    q: Optional[str] = None,            # arama kelimesi (query)
    category: Optional[str] = None,
    owner_id: Optional[int] = None,
    status_filter: Optional[str] = None,  # "active" | "swapped" | None (all)
    sort: Optional[str] = None,           # "newest" | "oldest"
    skip: int = 0,                      # Listeyi sayfalara bölmek için
    limit: int=50,
    city: Optional[str] = None,
    district: Optional[str] = None,
    neighborhood: Optional[str] = None,
) -> List[Product]:

    stmt = select(Product).join(UserModel, Product.owner_id == UserModel.id).filter(UserModel.is_active == True)

    if q:                                                           # Eğer arama kelimesi gönderilmişse bu blok çalışır
        # Basit arama: title ILIKE %q%
        stmt = stmt.filter(Product.title.ilike(f"%{q}%"))           # Title sütununda şu kelime geçiyor mu?

    if category:                                                    # Kullanıcı kategori seçmişse burası çalışır
        stmt = stmt.filter(Product.category == category)

    if owner_id:                                                    # Kullanıcı ID'si filtrelenecekse burası çalışır
        stmt = stmt.filter(Product.owner_id == owner_id)

    if status_filter == "active":
        stmt = stmt.filter((Product.is_swapped == False) | (Product.is_swapped == None))
    elif status_filter == "swapped":
        stmt = stmt.filter(Product.is_swapped == True)

    # Location filters directly on product columns
    if city:
        stmt = stmt.filter(Product.city == city)
    if district:
        stmt = stmt.filter(Product.district == district)
    if neighborhood:
        stmt = stmt.filter(Product.neighborhood == neighborhood)

    # Sort order
    if sort == "oldest":
        stmt = stmt.order_by(asc(Product.created_at))
    else:
        stmt = stmt.order_by(desc(Product.created_at))

    stmt = stmt.offset(skip).limit(min(limit, 100))
    # execute -> scalars -> all: gerçek Product listesi
    return list(db.execute(stmt).scalars().all())



# Var olan ürünü güncelle
def update_product(db: Session, product: Product, data: ProductUpdate) -> Product:

    if data.title is not None:
        product.title = data.title
    if data.description is not None:
        product.description = data.description
    if data.category is not None:
        product.category = data.category

    db.add(product)   # değişen objeyi oturuma ekli tut
    db.commit()       # UPDATE
    db.refresh(product)
    return product



# Ürün sil
def delete_product(db: Session, product: Product) -> None:
    db.delete(product)
    db.commit()       # DELETE
