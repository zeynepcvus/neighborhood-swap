from fastapi import APIRouter, Query
from typing import Optional, List
import os
import json

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query, status
from sqlalchemy.orm import Session

from mahalle_takas_backend.database import get_db
from mahalle_takas_backend.models.user import User
from mahalle_takas_backend.dependencies.auth import get_current_user
from mahalle_takas_backend.models.product import Product

from mahalle_takas_backend.schemas.product import ProductCreate, ProductOut, ProductUpdate, NearbyResponse
from mahalle_takas_backend.crud.product import (
    create_product,
    get_products,
    get_product_by_id,
    update_product,
    delete_product,
)

router = APIRouter(
    prefix="/products",   # Kapının başlangıcı: /products/...
    tags=["products"]     # Swagger'da grup adı
)


@router.post("/analyze-image")
async def analyze_image(
    file: UploadFile = File(...),
):
    """Analyze a product image using Gemini AI and return suggested title, description, and category."""
    import google.generativeai as genai

    allowed_categories = [
        "Electronics", "Home & Furniture", "Clothing & Accessories",
        "Books & Stationery", "Toys & Games", "Sports & Outdoors",
        "Appliances", "Tools & DIY", "Food & Beverages",
        "Health & Beauty", "Pet Supplies", "Baby & Kids", "Other"
    ]

    image_data = await file.read()
    content_type = file.content_type or "image/jpeg"

    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY not configured")

    try:
        genai.configure(api_key=api_key)
        model = genai.GenerativeModel("gemini-2.0-flash")

        categories_str = ", ".join(allowed_categories)
        prompt = f"""Analyze this product image and provide information for a marketplace listing in Turkish.

Return a JSON object with exactly these fields:
- title: A concise product title in Turkish (max 80 characters)
- description: A helpful product description in Turkish (2-3 sentences, max 300 characters)
- category: Must be exactly one of: {categories_str}
- confidence: A number from 0 to 1 indicating your confidence

Respond with ONLY the JSON object, no other text."""

        image_part = {"mime_type": content_type, "data": image_data}
        response = model.generate_content([prompt, image_part])

        response_text = response.text.strip()
        if response_text.startswith("```"):
            response_text = response_text.split("```")[1]
            if response_text.startswith("json"):
                response_text = response_text[4:]

        result = json.loads(response_text)

        if result.get("category") not in allowed_categories:
            result["category"] = "Other"

        return result
    except HTTPException:
        raise
    except json.JSONDecodeError as e:
        raise HTTPException(status_code=500, detail=f"AI yanıtı JSON formatında değil: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI analizi başarısız: {str(e)}")


# Ürün ekle (multiple image upload destekli, max 4 resim)
@router.post("/", response_model=ProductOut, status_code=status.HTTP_201_CREATED)
async def create_product_endpoint(
    title: str = Form(...),
    category: str = Form(...),
    description: Optional[str] = Form(None),
    city: Optional[str] = Form(None),
    district: Optional[str] = Form(None),
    neighborhood: Optional[str] = Form(None),
    images: List[UploadFile] = File(default=[]),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Filter out empty file uploads
    valid_images = [img for img in images if img.filename]

    # Limit to 4 images
    if len(valid_images) > 4:
        valid_images = valid_images[:4]

    image_filename: Optional[str] = None
    extra_filenames: List[str] = []

    if valid_images:
        os.makedirs("static/images", exist_ok=True)
        # First image is main
        main_img = valid_images[0]
        image_filename = f"{current_user.id}_{main_img.filename}"
        dest_path = os.path.join("static", "images", image_filename)
        content = await main_img.read()
        with open(dest_path, "wb") as f:
            f.write(content)

        # Remaining images as extras
        for idx, extra_img in enumerate(valid_images[1:], start=1):
            extra_fn = f"{current_user.id}_{idx}_{extra_img.filename}"
            extra_path = os.path.join("static", "images", extra_fn)
            content = await extra_img.read()
            with open(extra_path, "wb") as f:
                f.write(content)
            extra_filenames.append(extra_fn)

    extra_images_json = json.dumps(extra_filenames) if extra_filenames else None

    # Auto-fill location from user profile if not provided
    final_city = city or current_user.city
    final_district = district or current_user.district
    final_neighborhood = neighborhood or current_user.neighborhood

    data = ProductCreate(
        title=title,
        description=description,
        category=category,
        city=final_city,
        district=final_district,
        neighborhood=final_neighborhood,
    )
    product = create_product(
        db=db,
        data=data,
        owner_id=current_user.id,
        image_filename=image_filename,
        extra_images=extra_images_json,
    )
    return product


# Tüm ürünleri listele (opsiyonel filtreler: q, category, skip, limit, status)
@router.get("/", response_model=List[ProductOut])
def list_products_endpoint(
    q: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    sort: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    city: Optional[str] = Query(None),
    district: Optional[str] = Query(None),
    neighborhood: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    products = get_products(db, q=q, category=category, status_filter=status_filter, sort=sort, skip=skip, limit=limit, city=city, district=district, neighborhood=neighborhood)
    return products


@router.get("/nearby", response_model=NearbyResponse)
def get_nearby_products(
    city: Optional[str] = Query(None),
    district: Optional[str] = Query(None),
    neighborhood: Optional[str] = Query(None),
    q: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    """Smart search: exact neighborhood → same district → same city."""
    base = dict(q=q, category=category, sort="newest", limit=100)

    if neighborhood and district and city:
        exact = get_products(db, city=city, district=district, neighborhood=neighborhood, **base)
        if exact:
            return NearbyResponse(exact_matches=exact, nearby_matches=[], search_level="neighborhood")
        nearby = get_products(db, city=city, district=district, **base)
        if nearby:
            return NearbyResponse(exact_matches=[], nearby_matches=nearby, search_level="district")
        city_prod = get_products(db, city=city, **base)
        return NearbyResponse(exact_matches=[], nearby_matches=city_prod, search_level="city")

    if district and city:
        exact = get_products(db, city=city, district=district, **base)
        if exact:
            return NearbyResponse(exact_matches=exact, nearby_matches=[], search_level="district")
        city_prod = get_products(db, city=city, **base)
        return NearbyResponse(exact_matches=[], nearby_matches=city_prod, search_level="city")

    if city:
        city_prod = get_products(db, city=city, **base)
        return NearbyResponse(exact_matches=city_prod, nearby_matches=[], search_level="city")

    all_prod = get_products(db, **base)
    return NearbyResponse(exact_matches=all_prod, nearby_matches=[], search_level="all")


@router.get("/me", response_model=List[ProductOut])
def my_products(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(Product)
          .filter(Product.owner_id == current_user.id)
          .order_by(Product.id.desc())
          .all()
    )


# Tek ürün detayı
@router.get("/{product_id}", response_model=ProductOut)
def get_product_detail_endpoint(product_id: int, db: Session = Depends(get_db)):
    product = get_product_by_id(db, product_id)
    if product is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ürün bulunamadı")
    return product


# Ürün sil
@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_product_endpoint(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    product = get_product_by_id(db, product_id)         # product_id ile veritabanında o ürünü bulur
    if product is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ürün bulunamadı")

    if product.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Bu ürünü silme yetkiniz yok")

    delete_product(db, product)
    return


@router.put("/{product_id}", response_model=ProductOut)
def update_product_endpoint(
    product_id: int,
    data: ProductUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    product = get_product_by_id(db, product_id)
    if product is None:
        raise HTTPException(status_code=404, detail="Ürün bulunamadı")
    if product.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Bu ürünü güncelleme yetkiniz yok")

    product = update_product(db, product, data)
    return product
