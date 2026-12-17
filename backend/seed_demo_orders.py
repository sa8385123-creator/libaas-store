"""
Adds DEMO orders spread over the last 60 days so the admin dashboard has data to show.

Run from the backend folder (venv active):
    python seed_demo_orders.py

Safe to run once. Run it again only with --force. Demo customers use @demo.libaas.test emails.
Stock levels are not changed.
"""
import random
import sys
from datetime import datetime, timedelta
from decimal import Decimal

from sqlalchemy import func, select

from app import database, models
from app.security import hash_password

CITIES = ["Karachi", "Lahore", "Islamabad", "Rawalpindi", "Faisalabad", "Multan", "Peshawar", "Quetta"]
NAMES = ["Sara Khan", "Hamza Ali", "Maryam Sheikh", "Usman Tariq", "Hina Raza", "Zain Abbas",
         "Noor Fatima", "Bilal Ahmed", "Ayesha Malik", "Daniyal Qureshi", "Iqra Siddiqui", "Farhan Javed"]


def main(force: bool = False) -> None:
    random.seed(7)
    db = database.SessionLocal()
    try:
        existing = db.scalar(select(func.count(models.Order.id)))
        if existing > 15 and not force:
            print(f"There are already {existing} orders. Use --force to add demo orders anyway.")
            return

        # Demo customers
        customers = []
        for i, name in enumerate(NAMES):
            email = f"customer{i + 1}@demo.libaas.test"
            user = db.scalar(select(models.User).where(models.User.email == email))
            if not user:
                user = models.User(
                    name=name, email=email, password_hash=hash_password("demo1234"),
                    phone=f"03{random.randint(0, 4)}{random.randint(10000000, 99999999)}",
                    address=f"House {random.randint(1, 80)}, Block {random.choice('ABCDEF')}",
                    city=random.choice(CITIES), role="customer",
                    created_at=datetime.now() - timedelta(days=random.randint(5, 80)),
                )
                db.add(user)
            customers.append(user)
        db.flush()

        products = db.scalars(select(models.Product).where(models.Product.is_active.is_(True))).all()
        weights = [3 if p.department == "women" else 2 if p.department in ("men", "jewellery") else 1 for p in products]

        now = datetime.now()
        created = 0
        for day in range(59, -1, -1):
            # More orders on recent days and on weekends, a few busy days
            base = 1 + (60 - day) // 20
            n = random.randint(max(0, base - 1), base + 2)
            when_day = now - timedelta(days=day)
            if when_day.weekday() in (4, 5):
                n += 1
            if day in (12, 27, 41):
                n += 3
            for _ in range(n):
                user = random.choice(customers)
                chosen = random.choices(products, weights, k=random.choice([1, 1, 1, 2, 2, 3]))
                seen, lines = set(), []
                for p in chosen:
                    if p.id in seen:
                        continue
                    seen.add(p.id)
                    sizes = [s.strip() for s in p.sizes.split(",")] if p.sizes else []
                    price = p.sale_price if p.sale_price is not None else p.price
                    lines.append((p, random.choice(sizes) if sizes else "", random.choice([1, 1, 1, 2]), price))
                subtotal = sum(Decimal(q) * Decimal(pr) for _, _, q, pr in lines)
                shipping = Decimal(0) if subtotal >= 5000 else Decimal(250)

                created_at = when_day.replace(hour=random.randint(9, 22), minute=random.randint(0, 59), second=0, microsecond=0)
                if created_at > now:
                    created_at = now - timedelta(minutes=random.randint(5, 90))

                age = day
                if age > 10:
                    status = random.choices(["delivered", "cancelled"], [92, 8])[0]
                elif age > 4:
                    status = random.choices(["delivered", "shipped", "cancelled"], [60, 32, 8])[0]
                else:
                    status = random.choices(["pending", "confirmed", "shipped", "cancelled"], [40, 30, 22, 8])[0]

                method = random.choices(["cod", "card", "jazzcash"], [55, 25, 20])[0]
                order = models.Order(
                    user_id=user.id, status=status, total_amount=subtotal + shipping,
                    shipping_name=user.name, shipping_phone=user.phone or "03001234567",
                    shipping_address=user.address or "House 1, Block A", shipping_city=user.city or "Karachi",
                    created_at=created_at,
                )
                for p, size, qty, price in lines:
                    order.items.append(models.OrderItem(
                        product_id=p.id, product_name=p.name, size=size, quantity=qty, unit_price=price))

                if method == "cod":
                    pay_status = "paid" if status == "delivered" else "failed" if status == "cancelled" else "pending"
                    ref = None
                else:
                    pay_status = "refunded" if status == "cancelled" else "paid"
                    ref = f"{'CARD' if method == 'card' else 'JC'}-{random.randint(10**9, 10**10 - 1):X}"
                order.payment = models.Payment(
                    method=method, status=pay_status, amount=subtotal + shipping, transaction_ref=ref,
                    created_at=created_at,
                    paid_at=created_at if pay_status in ("paid", "refunded") else None,
                )
                db.add(order)
                created += 1

        db.commit()
        print(f"Added {created} demo orders from {len(customers)} demo customers.")
    finally:
        db.close()


if __name__ == "__main__":
    main(force="--force" in sys.argv)