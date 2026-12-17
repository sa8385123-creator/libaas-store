"""Shared business rules for checkout, shipping and cancelling orders."""
import re
import uuid
from datetime import datetime
from decimal import Decimal

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Order, Product

SHIPPING_FEE = Decimal("250.00")
FREE_SHIPPING_OVER = Decimal("5000.00")


def shipping_for(subtotal: Decimal) -> Decimal:
    return Decimal("0.00") if subtotal >= FREE_SHIPPING_OVER else SHIPPING_FEE


def luhn_ok(number: str) -> bool:
    total = 0
    for i, ch in enumerate(reversed(number)):
        d = int(ch)
        if i % 2 == 1:
            d *= 2
            if d > 9:
                d -= 9
        total += d
    return total % 10 == 0


def _ref(prefix: str) -> str:
    return f"{prefix}-{uuid.uuid4().hex[:12].upper()}"


def process_payment(data) -> tuple[str, str | None]:
    """Simulated payment gateway. Returns (payment_status, transaction_ref).

    Nothing real is charged and card details are never saved.
    Test card that is declined: 4000 0000 0000 0002
    Test card that works:       4242 4242 4242 4242
    """
    method = data.payment_method

    if method == "cod":
        return "pending", None

    if method == "card":
        number = re.sub(r"[\s-]", "", data.card_number or "")
        if not number.isdigit() or not 13 <= len(number) <= 19 or not luhn_ok(number):
            raise HTTPException(400, "Invalid card number")

        match = re.fullmatch(r"(0[1-9]|1[0-2])/(\d{2})", (data.card_expiry or "").strip())
        if not match:
            raise HTTPException(400, "Card expiry must look like MM/YY")
        month, year = int(match.group(1)), 2000 + int(match.group(2))
        now = datetime.now()
        if (year, month) < (now.year, now.month):
            raise HTTPException(400, "Card has expired")

        if not re.fullmatch(r"\d{3,4}", (data.card_cvv or "").strip()):
            raise HTTPException(400, "Invalid CVV")

        if number == "4000000000000002":
            raise HTTPException(402, "Payment declined by the bank (test card)")
        return "paid", _ref("CARD")

    if method == "jazzcash":
        number = re.sub(r"[\s-]", "", data.jazzcash_number or "")
        if not re.fullmatch(r"03\d{9}", number):
            raise HTTPException(400, "Enter a valid JazzCash number like 03001234567")
        return "paid", _ref("JC")

    raise HTTPException(400, "Unknown payment method")


def cancel_order(db: Session, order: Order) -> None:
    """Cancels an order, returns stock and updates the payment. Caller commits."""
    if order.status not in ("pending", "confirmed"):
        raise HTTPException(400, f"Cannot cancel an order that is {order.status}")

    product_ids = sorted({item.product_id for item in order.items})
    products = {
        p.id: p
        for p in db.scalars(
            select(Product).where(Product.id.in_(product_ids)).order_by(Product.id).with_for_update()
        )
    }
    for item in order.items:
        products[item.product_id].stock += item.quantity

    order.status = "cancelled"
    if order.payment:
        order.payment.status = "refunded" if order.payment.status == "paid" else "failed"