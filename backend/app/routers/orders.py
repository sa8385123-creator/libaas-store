from datetime import datetime
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.database import get_db
from app.deps import get_current_user
from app.models import CartItem, Order, OrderItem, Payment, Product, User
from app.schemas import CheckoutIn, OrderItemOut, OrderOut, PaymentOut
from app.services import cancel_order, process_payment, shipping_for

router = APIRouter(prefix="/orders", tags=["Orders"])


def order_options():
    return (
        selectinload(Order.items).joinedload(OrderItem.product),
        joinedload(Order.payment),
    )


def to_order_out(order: Order) -> OrderOut:
    items = [
        OrderItemOut(
            product_id=i.product_id,
            product_name=i.product_name,
            image_url=i.product.image_url if i.product else None,
            size=i.size,
            quantity=i.quantity,
            unit_price=float(i.unit_price),
            line_total=float(i.unit_price * i.quantity),
        )
        for i in order.items
    ]
    items_subtotal = sum((i.unit_price * i.quantity for i in order.items), Decimal("0"))
    return OrderOut(
        id=order.id,
        status=order.status,
        created_at=order.created_at,
        items=items,
        items_subtotal=float(items_subtotal),
        shipping_fee=float(order.total_amount - items_subtotal),
        total_amount=float(order.total_amount),
        shipping_name=order.shipping_name,
        shipping_phone=order.shipping_phone,
        shipping_address=order.shipping_address,
        shipping_city=order.shipping_city,
        payment=PaymentOut.model_validate(order.payment) if order.payment else None,
    )


def load_own_order(db: Session, user: User, order_id: int) -> Order:
    order = db.scalar(
        select(Order).where(Order.id == order_id).options(*order_options())
    )
    if not order or order.user_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Order not found")
    return order


@router.post("/checkout", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
def checkout(
    data: CheckoutIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cart_items = db.scalars(
        select(CartItem).where(CartItem.user_id == user.id).order_by(CartItem.id)
    ).all()
    if not cart_items:
        raise HTTPException(400, "Your cart is empty")

    # Lock the products (in a fixed order) so two buyers can't take the last item
    product_ids = sorted({c.product_id for c in cart_items})
    products = {
        p.id: p
        for p in db.scalars(
            select(Product).where(Product.id.in_(product_ids)).order_by(Product.id).with_for_update()
        )
    }

    subtotal = Decimal("0")
    for c in cart_items:
        p = products.get(c.product_id)
        if not p or not p.is_active:
            raise HTTPException(400, "A product in your cart is no longer available")
        if p.stock < c.quantity:
            raise HTTPException(
                400, f"Only {p.stock} left in stock for {p.name}. Please update your cart."
            )
        price = p.sale_price if p.sale_price is not None else p.price
        subtotal += price * c.quantity

    shipping = shipping_for(subtotal)
    total = subtotal + shipping

    # Simulated payment (raises an error and creates nothing if it fails)
    payment_status, reference = process_payment(data)

    order = Order(
        user_id=user.id,
        status="confirmed" if payment_status == "paid" else "pending",
        total_amount=total,
        shipping_name=data.shipping_name.strip(),
        shipping_phone=data.shipping_phone.strip(),
        shipping_address=data.shipping_address.strip(),
        shipping_city=data.shipping_city.strip(),
    )
    db.add(order)

    for c in cart_items:
        p = products[c.product_id]
        price = p.sale_price if p.sale_price is not None else p.price
        order.items.append(
            OrderItem(
                product_id=p.id,
                product_name=p.name,
                size=c.size,
                quantity=c.quantity,
                unit_price=price,
            )
        )
        p.stock -= c.quantity
        db.delete(c)

    order.payment = Payment(
        method=data.payment_method,
        status=payment_status,
        amount=total,
        transaction_ref=reference,
        paid_at=datetime.now() if payment_status == "paid" else None,
    )
    db.commit()

    return to_order_out(load_own_order(db, user, order.id))


@router.get("", response_model=list[OrderOut])
def my_orders(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    orders = db.scalars(
        select(Order)
        .where(Order.user_id == user.id)
        .options(*order_options())
        .order_by(Order.id.desc())
    ).all()
    return [to_order_out(o) for o in orders]


@router.get("/{order_id}", response_model=OrderOut)
def get_order(
    order_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    return to_order_out(load_own_order(db, user, order_id))


@router.post("/{order_id}/cancel", response_model=OrderOut)
def cancel_my_order(
    order_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    order = load_own_order(db, user, order_id)
    cancel_order(db, order)
    db.commit()
    return to_order_out(load_own_order(db, user, order_id))