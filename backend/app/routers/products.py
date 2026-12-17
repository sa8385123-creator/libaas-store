import math

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import DEPARTMENTS, Category, Product, Review
from app.schemas import CategoryOut, ProductListOut, ProductOut

router = APIRouter(tags=["Shop"])


def rating_subquery():
    """Average rating and review count for each product."""
    return (
        select(
            Review.product_id.label("product_id"),
            func.avg(Review.rating).label("avg_rating"),
            func.count(Review.id).label("review_count"),
        )
        .group_by(Review.product_id)
        .subquery()
    )


def to_product_out(product: Product, avg_rating, review_count) -> ProductOut:
    sizes = [s.strip() for s in product.sizes.split(",")] if product.sizes else []
    final = product.sale_price if product.sale_price is not None else product.price
    return ProductOut(
        id=product.id,
        name=product.name,
        description=product.description,
        price=float(product.price),
        sale_price=float(product.sale_price) if product.sale_price is not None else None,
        final_price=float(final),
        stock=product.stock,
        department=product.department,
        category_id=product.category_id,
        category_name=product.category.name,
        sizes=sizes,
        material=product.material,
        image_url=product.image_url,
        avg_rating=round(float(avg_rating), 1) if avg_rating is not None else 0.0,
        review_count=int(review_count or 0),
    )


@router.get("/categories", response_model=list[CategoryOut])
def list_categories(department: str | None = None, db: Session = Depends(get_db)):
    stmt = select(Category).order_by(Category.department, Category.name)
    if department:
        stmt = stmt.where(Category.department == department)
    return db.scalars(stmt).all()


@router.get("/products", response_model=ProductListOut)
def list_products(
    q: str | None = Query(None, description="Search in name and description"),
    department: str | None = Query(None, description="men, women, children, jewellery"),
    category_id: int | None = None,
    min_price: float | None = Query(None, ge=0),
    max_price: float | None = Query(None, ge=0),
    on_sale: bool = False,
    sort: str = Query("newest", description="newest, price_asc, price_desc, name, rating"),
    page: int = Query(1, ge=1),
    page_size: int = Query(12, ge=1, le=50),
    db: Session = Depends(get_db),
):
    if department and department not in DEPARTMENTS:
        raise HTTPException(400, f"department must be one of {', '.join(DEPARTMENTS)}")

    price_expr = func.coalesce(Product.sale_price, Product.price)

    filters = [Product.is_active.is_(True)]
    if q:
        like = f"%{q.strip()}%"
        filters.append(or_(Product.name.like(like), Product.description.like(like)))
    if department:
        filters.append(Product.department == department)
    if category_id:
        filters.append(Product.category_id == category_id)
    if min_price is not None:
        filters.append(price_expr >= min_price)
    if max_price is not None:
        filters.append(price_expr <= max_price)
    if on_sale:
        filters.append(Product.sale_price.is_not(None))

    total = db.scalar(select(func.count()).select_from(Product).where(*filters)) or 0

    ratings = rating_subquery()
    stmt = (
        select(Product, ratings.c.avg_rating, ratings.c.review_count)
        .outerjoin(ratings, ratings.c.product_id == Product.id)
        .options(joinedload(Product.category))
        .where(*filters)
    )

    if sort == "price_asc":
        stmt = stmt.order_by(price_expr.asc(), Product.id.desc())
    elif sort == "price_desc":
        stmt = stmt.order_by(price_expr.desc(), Product.id.desc())
    elif sort == "name":
        stmt = stmt.order_by(Product.name.asc())
    elif sort == "rating":
        stmt = stmt.order_by(func.coalesce(ratings.c.avg_rating, 0).desc(), Product.id.desc())
    else:  # newest
        stmt = stmt.order_by(Product.id.desc())

    stmt = stmt.offset((page - 1) * page_size).limit(page_size)
    rows = db.execute(stmt).all()

    return ProductListOut(
        items=[to_product_out(p, avg, cnt) for p, avg, cnt in rows],
        total=total,
        page=page,
        pages=max(1, math.ceil(total / page_size)),
    )


@router.get("/products/{product_id}", response_model=ProductOut)
def get_product(product_id: int, db: Session = Depends(get_db)):
    ratings = rating_subquery()
    row = db.execute(
        select(Product, ratings.c.avg_rating, ratings.c.review_count)
        .outerjoin(ratings, ratings.c.product_id == Product.id)
        .options(joinedload(Product.category))
        .where(Product.id == product_id, Product.is_active.is_(True))
    ).first()
    if not row:
        raise HTTPException(404, "Product not found")
    product, avg, cnt = row
    return to_product_out(product, avg, cnt)