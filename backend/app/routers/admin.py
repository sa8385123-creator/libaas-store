import shutil
import uuid
from datetime import date, datetime, timedelta
from decimal import Decimal
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.deps import require_admin
from app.models import (
    CartItem, Category, Order, OrderItem, Payment, Product, Review, User,
)
from app.routers.orders import order_options, to_order_out
from app.routers.products import rating_subquery, to_product_out
from app.schemas import (
    AdminCustomerOut, AdminOrderOut, AdminProductOut, CategoryIn, CategoryOut,
    DailySales, DepartmentSales, OrderStatusUpdate, ProductIn, SalesReportOut,
    StatsOut, TopProduct,
)
from app.services import cancel_order

router = APIRouter(prefix="/admin", tags=["Admin"], dependencies=[Depends(require_admin)])

UPLOAD_DIR = Path("uploads")
ALLOWED_TYPES = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}
MAX_UPLOAD_BYTES = 5 * 1024 * 1024
LOW_STOCK_LIMIT = 10


# ------------------------------------------------------------------ helpers
def admin_order_out(order: Order):
    base = to_order_out(order)
    return AdminOrderOut(
        **base.model_dump(),
        customer_name=order.user.name,
        customer_email=order.user.email,
    )


def admin_product_out(product: Product, avg, cnt) -> AdminProductOut:
    base = to_product_out(product, avg, cnt)
    return AdminProductOut(**base.model_dump(), is_active=product.is_active)


def validate_product_input(db: Session, data: ProductIn) -> Category:
    category = db.get(Category, data.category_id)
    if not category:
        raise HTTPException(400, "Category does not exist")
    if data.sale_price is not None and data.sale_price >= data.price:
        raise HTTPException(400, "Sale price must be lower than the normal price")
    return category


def clean_sizes(department: str, sizes: str | None) -> str | None:
    if department == "jewellery" or not sizes:
        return None
    parts = [s.strip() for s in sizes.split(",") if s.strip()]
    return ",".join(parts) or None


# --------------------------------------------------------------- dashboard
@router.get("/stats", response_model=StatsOut)
def stats(db: Session = Depends(get_db)):
    revenue = db.scalar(
        select(func.coalesce(func.sum(Payment.amount), 0)).where(Payment.status == "paid")
    )
    # Cash on delivery orders count as revenue once delivered
    cod_delivered = db.scalar(
        select(func.coalesce(func.sum(Order.total_amount), 0))
        .join(Payment, Payment.order_id == Order.id)
        .where(Payment.method == "cod", Order.status == "delivered", Payment.status != "paid")
    )
    recent = db.scalars(
        select(Order).options(*order_options(), joinedload(Order.user))
        .order_by(Order.id.desc()).limit(5)
    ).all()
    return StatsOut(
        total_revenue=float(Decimal(revenue) + Decimal(cod_delivered)),
        total_orders=db.scalar(select(func.count(Order.id)).where(Order.status != "cancelled")) or 0,
        pending_orders=db.scalar(select(func.count(Order.id)).where(Order.status == "pending")) or 0,
        total_customers=db.scalar(select(func.count(User.id)).where(User.role == "customer")) or 0,
        total_products=db.scalar(select(func.count(Product.id)).where(Product.is_active.is_(True))) or 0,
        low_stock_count=db.scalar(
            select(func.count(Product.id)).where(
                Product.is_active.is_(True), Product.stock <= LOW_STOCK_LIMIT
            )
        ) or 0,
        recent_orders=[admin_order_out(o) for o in recent],
    )


@router.get("/reports/sales", response_model=SalesReportOut)
def sales_report(days: int = Query(30, ge=1, le=365), db: Session = Depends(get_db)):
    since = datetime.combine(date.today() - timedelta(days=days - 1), datetime.min.time())
    valid = (Order.created_at >= since, Order.status != "cancelled")

    day_col = func.date(Order.created_at)
    rows = db.execute(
        select(day_col, func.count(Order.id), func.coalesce(func.sum(Order.total_amount), 0))
        .where(*valid).group_by(day_col).order_by(day_col)
    ).all()
    by_day = {str(d): (n, float(r)) for d, n, r in rows}

    daily = []
    for i in range(days):  # include days with no sales as zero
        d = (since.date() + timedelta(days=i)).isoformat()
        n, r = by_day.get(d, (0, 0.0))
        daily.append(DailySales(date=d, orders=n, revenue=r))

    revenue_expr = func.sum(OrderItem.unit_price * OrderItem.quantity)
    units_expr = func.sum(OrderItem.quantity)
    top = db.execute(
        select(OrderItem.product_id, OrderItem.product_name, units_expr, revenue_expr)
        .join(Order, Order.id == OrderItem.order_id)
        .where(*valid)
        .group_by(OrderItem.product_id, OrderItem.product_name)
        .order_by(units_expr.desc()).limit(5)
    ).all()
    by_dept = db.execute(
        select(Product.department, units_expr, revenue_expr)
        .join(OrderItem, OrderItem.product_id == Product.id)
        .join(Order, Order.id == OrderItem.order_id)
        .where(*valid).group_by(Product.department).order_by(revenue_expr.desc())
    ).all()

    return SalesReportOut(
        days=days,
        daily=daily,
        top_products=[
            TopProduct(product_id=pid, name=n, units_sold=int(u), revenue=float(r))
            for pid, n, u, r in top
        ],
        by_department=[
            DepartmentSales(department=d, units_sold=int(u), revenue=float(r))
            for d, u, r in by_dept
        ],
    )


# ---------------------------------------------------------------- products
@router.get("/products", response_model=list[AdminProductOut])
def admin_list_products(
    q: str | None = None, db: Session = Depends(get_db)
):
    ratings = rating_subquery()
    stmt = (
        select(Product, ratings.c.avg_rating, ratings.c.review_count)
        .outerjoin(ratings, ratings.c.product_id == Product.id)
        .options(joinedload(Product.category))
        .order_by(Product.id.desc())
    )
    if q:
        stmt = stmt.where(Product.name.like(f"%{q.strip()}%"))
    return [admin_product_out(p, a, c) for p, a, c in db.execute(stmt).all()]


def _load_product_out(db: Session, product_id: int) -> AdminProductOut:
    ratings = rating_subquery()
    row = db.execute(
        select(Product, ratings.c.avg_rating, ratings.c.review_count)
        .outerjoin(ratings, ratings.c.product_id == Product.id)
        .options(joinedload(Product.category))
        .where(Product.id == product_id)
    ).first()
    if not row:
        raise HTTPException(404, "Product not found")
    return admin_product_out(*row)


@router.post("/products", response_model=AdminProductOut, status_code=status.HTTP_201_CREATED)
def create_product(data: ProductIn, db: Session = Depends(get_db)):
    category = validate_product_input(db, data)
    product = Product(
        name=data.name.strip(),
        description=data.description,
        price=Decimal(str(data.price)),
        sale_price=Decimal(str(data.sale_price)) if data.sale_price is not None else None,
        stock=data.stock,
        department=category.department,       # always follows the category
        category_id=category.id,
        sizes=clean_sizes(category.department, data.sizes),
        material=data.material if category.department == "jewellery" else None,
        image_url=data.image_url,
        is_active=data.is_active,
    )
    db.add(product)
    db.commit()
    return _load_product_out(db, product.id)


@router.put("/products/{product_id}", response_model=AdminProductOut)
def update_product(product_id: int, data: ProductIn, db: Session = Depends(get_db)):
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(404, "Product not found")
    category = validate_product_input(db, data)

    product.name = data.name.strip()
    product.description = data.description
    product.price = Decimal(str(data.price))
    product.sale_price = Decimal(str(data.sale_price)) if data.sale_price is not None else None
    product.stock = data.stock
    product.department = category.department
    product.category_id = category.id
    product.sizes = clean_sizes(category.department, data.sizes)
    product.material = data.material if category.department == "jewellery" else None
    product.image_url = data.image_url
    product.is_active = data.is_active
    db.commit()
    return _load_product_out(db, product.id)


@router.delete("/products/{product_id}")
def delete_product(product_id: int, db: Session = Depends(get_db)):
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(404, "Product not found")

    ordered = db.scalar(select(OrderItem.id).where(OrderItem.product_id == product_id).limit(1))
    if ordered:
        # Keep order history intact: hide the product instead of deleting it
        product.is_active = False
        db.commit()
        return {"deleted": False, "hidden": True,
                "message": "Product has past orders, so it was hidden instead of deleted"}

    for item in db.scalars(select(CartItem).where(CartItem.product_id == product_id)):
        db.delete(item)
    db.delete(product)
    db.commit()
    return {"deleted": True, "hidden": False, "message": "Product deleted"}


@router.post("/upload")
def upload_image(file: UploadFile = File(...)):
    """Uploads a product image. Put the returned image_url in the product."""
    ext = ALLOWED_TYPES.get(file.content_type or "")
    if not ext:
        raise HTTPException(400, "Only JPG, PNG or WEBP images are allowed")

    UPLOAD_DIR.mkdir(exist_ok=True)
    name = f"{uuid.uuid4().hex}{ext}"
    target = UPLOAD_DIR / name

    size = 0
    with target.open("wb") as out:
        while chunk := file.file.read(1024 * 1024):
            size += len(chunk)
            if size > MAX_UPLOAD_BYTES:
                out.close()
                target.unlink(missing_ok=True)
                raise HTTPException(400, "Image is too large (maximum 5 MB)")
            out.write(chunk)
    return {"image_url": f"/uploads/{name}"}


# -------------------------------------------------------------- categories
@router.post("/categories", response_model=CategoryOut, status_code=status.HTTP_201_CREATED)
def create_category(data: CategoryIn, db: Session = Depends(get_db)):
    name = data.name.strip()
    slug = f"{data.department}-{name.lower().replace(' ', '-')}"
    if db.scalar(select(Category.id).where(Category.slug == slug)):
        raise HTTPException(409, "This category already exists")
    category = Category(name=name, slug=slug, department=data.department)
    db.add(category)
    db.commit()
    db.refresh(category)
    return category


@router.put("/categories/{category_id}", response_model=CategoryOut)
def update_category(category_id: int, data: CategoryIn, db: Session = Depends(get_db)):
    category = db.get(Category, category_id)
    if not category:
        raise HTTPException(404, "Category not found")
    name = data.name.strip()
    slug = f"{data.department}-{name.lower().replace(' ', '-')}"
    clash = db.scalar(select(Category.id).where(Category.slug == slug, Category.id != category_id))
    if clash:
        raise HTTPException(409, "This category already exists")
    if data.department != category.department and db.scalar(
        select(Product.id).where(Product.category_id == category_id).limit(1)
    ):
        raise HTTPException(400, "Move or delete this category's products before changing its department")
    category.name, category.slug, category.department = name, slug, data.department
    db.commit()
    db.refresh(category)
    return category


@router.delete("/categories/{category_id}")
def delete_category(category_id: int, db: Session = Depends(get_db)):
    category = db.get(Category, category_id)
    if not category:
        raise HTTPException(404, "Category not found")
    if db.scalar(select(Product.id).where(Product.category_id == category_id).limit(1)):
        raise HTTPException(400, "This category still has products. Move or delete them first")
    db.delete(category)
    db.commit()
    return {"deleted": True}


# ------------------------------------------------------------------ orders
@router.get("/orders", response_model=list[AdminOrderOut])
def admin_list_orders(
    status_filter: str | None = Query(None, alias="status"),
    db: Session = Depends(get_db),
):
    stmt = select(Order).options(*order_options(), joinedload(Order.user)).order_by(Order.id.desc())
    if status_filter:
        stmt = stmt.where(Order.status == status_filter)
    return [admin_order_out(o) for o in db.scalars(stmt).all()]


def _load_order(db: Session, order_id: int) -> Order:
    order = db.scalar(
        select(Order).where(Order.id == order_id)
        .options(*order_options(), joinedload(Order.user))
    )
    if not order:
        raise HTTPException(404, "Order not found")
    return order


@router.get("/orders/{order_id}", response_model=AdminOrderOut)
def admin_get_order(order_id: int, db: Session = Depends(get_db)):
    return admin_order_out(_load_order(db, order_id))


# Allowed moves: an order can only go forward (or be cancelled early)
NEXT_STATUS = {
    "pending": {"confirmed", "cancelled"},
    "confirmed": {"shipped", "cancelled"},
    "shipped": {"delivered"},
    "delivered": set(),
    "cancelled": set(),
}


@router.put("/orders/{order_id}/status", response_model=AdminOrderOut)
def update_order_status(
    order_id: int, data: OrderStatusUpdate, db: Session = Depends(get_db)
):
    order = _load_order(db, order_id)
    new = data.status
    if new == order.status:
        return admin_order_out(order)
    if new not in NEXT_STATUS[order.status]:
        raise HTTPException(
            400, f"Cannot change an order from {order.status} to {new}"
        )

    if new == "cancelled":
        cancel_order(db, order)           # returns stock, updates payment
    else:
        order.status = new
        if new == "delivered" and order.payment and order.payment.status == "pending":
            # Cash on delivery is collected when the order is delivered
            order.payment.status = "paid"
            order.payment.paid_at = datetime.now()
    db.commit()
    return admin_order_out(_load_order(db, order_id))


# --------------------------------------------------------------- customers
@router.get("/customers", response_model=list[AdminCustomerOut])
def list_customers(db: Session = Depends(get_db)):
    spent = func.coalesce(func.sum(Order.total_amount), 0)
    rows = db.execute(
        select(User, func.count(Order.id), spent)
        .outerjoin(Order, (Order.user_id == User.id) & (Order.status != "cancelled"))
        .where(User.role == "customer")
        .group_by(User.id)
        .order_by(User.id.desc())
    ).all()
    return [
        AdminCustomerOut(
            id=u.id, name=u.name, email=u.email, phone=u.phone, city=u.city,
            is_active=u.is_active, created_at=u.created_at,
            order_count=int(n), total_spent=float(total),
        )
        for u, n, total in rows
    ]


@router.put("/customers/{user_id}/active", response_model=AdminCustomerOut)
def set_customer_active(user_id: int, active: bool, db: Session = Depends(get_db)):
    user = db.get(User, user_id)
    if not user or user.role != "customer":
        raise HTTPException(404, "Customer not found")
    user.is_active = active
    db.commit()
    for c in list_customers(db):
        if c.id == user_id:
            return c