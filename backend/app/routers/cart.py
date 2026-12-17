from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.deps import get_current_user
from app.models import CartItem, Product, User
from app.schemas import CartItemIn, CartItemOut, CartItemUpdate, CartOut

router = APIRouter(prefix="/cart", tags=["Cart"])


def build_cart(db: Session, user: User) -> CartOut:
    rows = db.scalars(
        select(CartItem)
        .where(CartItem.user_id == user.id)
        .options(joinedload(CartItem.product))
        .order_by(CartItem.id)
    ).all()

    items = []
    subtotal = Decimal("0")
    count = 0
    for row in rows:
        p = row.product
        price = p.sale_price if p.sale_price is not None else p.price
        line = price * row.quantity
        subtotal += line
        count += row.quantity
        items.append(
            CartItemOut(
                id=row.id,
                product_id=p.id,
                name=p.name,
                image_url=p.image_url,
                department=p.department,
                size=row.size,
                quantity=row.quantity,
                unit_price=float(price),
                line_total=float(line),
                stock=p.stock,
                in_stock=p.is_active and p.stock >= row.quantity,
            )
        )
    return CartOut(items=items, item_count=count, subtotal=float(subtotal))


def get_own_item(db: Session, user: User, item_id: int) -> CartItem:
    item = db.get(CartItem, item_id)
    if not item or item.user_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Cart item not found")
    return item


@router.get("", response_model=CartOut)
def view_cart(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return build_cart(db, user)


@router.post("/items", response_model=CartOut, status_code=status.HTTP_201_CREATED)
def add_to_cart(
    data: CartItemIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    product = db.get(Product, data.product_id)
    if not product or not product.is_active:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Product not found")

    # Size rules: clothing needs a valid size, jewellery must have none
    size = data.size.strip()
    available_sizes = [s.strip() for s in product.sizes.split(",")] if product.sizes else []
    if available_sizes:
        if size not in available_sizes:
            raise HTTPException(
                400, f"Please choose a size: {', '.join(available_sizes)}"
            )
    else:
        size = ""

    existing = db.scalar(
        select(CartItem).where(
            CartItem.user_id == user.id,
            CartItem.product_id == product.id,
            CartItem.size == size,
        )
    )
    new_quantity = data.quantity + (existing.quantity if existing else 0)
    if new_quantity > product.stock:
        raise HTTPException(
            400, f"Only {product.stock} in stock for {product.name}"
        )

    if existing:
        existing.quantity = new_quantity
    else:
        db.add(
            CartItem(
                user_id=user.id, product_id=product.id, size=size, quantity=data.quantity
            )
        )
    db.commit()
    return build_cart(db, user)


@router.put("/items/{item_id}", response_model=CartOut)
def update_cart_item(
    item_id: int,
    data: CartItemUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = get_own_item(db, user, item_id)
    if data.quantity > item.product.stock:
        raise HTTPException(400, f"Only {item.product.stock} in stock")
    item.quantity = data.quantity
    db.commit()
    return build_cart(db, user)


@router.delete("/items/{item_id}", response_model=CartOut)
def remove_cart_item(
    item_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = get_own_item(db, user, item_id)
    db.delete(item)
    db.commit()
    return build_cart(db, user)


@router.delete("", response_model=CartOut)
def clear_cart(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    for item in db.scalars(select(CartItem).where(CartItem.user_id == user.id)):
        db.delete(item)
    db.commit()
    return build_cart(db, user)