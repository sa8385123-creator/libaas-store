"""Fills the database with sample data.

Run from the backend folder:   python -m app.seed
Safe to run more than once: it skips anything that already exists.
"""
from urllib.parse import quote_plus

from sqlalchemy import select

from app.database import SessionLocal
from app.models import Category, Product, Review, User
from app.security import hash_password

# ---------------------------------------------------------------- categories
CATEGORIES = {
    "men": ["T-Shirts", "Shirts", "Jeans", "Shalwar Kameez"],
    "women": ["Dresses", "Kurtas", "Abayas", "Tops"],
    "children": ["Boys Wear", "Girls Wear", "Baby Wear"],
    "jewellery": ["Necklaces", "Earrings", "Bangles", "Rings"],
}

ADULT = "S,M,L,XL"
KIDS = "2-3Y,4-5Y,6-7Y,8-9Y"
BABY = "0-6M,6-12M,12-18M"

# (name, department, category, price, sale_price, stock, sizes, material, description)
PRODUCTS = [
    # ---- Men
    ("Classic White Crew Tee", "men", "T-Shirts", 1499, None, 60, ADULT, None,
     "Soft combed-cotton crew neck tee with a relaxed fit. A wardrobe essential."),
    ("Graphic Print Tee", "men", "T-Shirts", 1899, 1499, 40, ADULT, None,
     "Bold graphic print on breathable jersey cotton."),
    ("Oxford Button-Down Shirt", "men", "Shirts", 3499, None, 35, ADULT, None,
     "Smart oxford weave shirt, perfect for office or weekends."),
    ("Linen Summer Shirt", "men", "Shirts", 3999, 3299, 25, ADULT, None,
     "Lightweight linen blend that keeps you cool in hot weather."),
    ("Slim Fit Denim Jeans", "men", "Jeans", 4999, None, 45, "28,30,32,34,36", None,
     "Stretch denim with a slim, tapered leg and a comfortable rise."),
    ("Straight Cut Black Jeans", "men", "Jeans", 5299, 4499, 30, "28,30,32,34,36", None,
     "Deep black denim with a clean straight cut."),
    ("Cotton Shalwar Kameez - Sand", "men", "Shalwar Kameez", 5999, None, 30, ADULT, None,
     "Premium wash-and-wear cotton, tailored for everyday elegance."),
    ("Embroidered Kurta Set - Navy", "men", "Shalwar Kameez", 8499, 7499, 18, ADULT, None,
     "Festive navy set with fine collar and cuff embroidery."),
    # ---- Women
    ("Floral Maxi Dress", "women", "Dresses", 5499, 4699, 28, ADULT, None,
     "Flowing floral maxi dress with a cinched waist."),
    ("Satin Evening Dress", "women", "Dresses", 8999, None, 15, ADULT, None,
     "Elegant satin dress with a graceful drape for special occasions."),
    ("Printed Lawn Kurta", "women", "Kurtas", 3299, None, 50, ADULT, None,
     "Breathable lawn kurta with a modern block print."),
    ("Embroidered Chiffon Kurta", "women", "Kurtas", 6499, 5499, 22, ADULT, None,
     "Hand-finished embroidery on soft chiffon, ready for celebrations."),
    ("Black Nida Abaya", "women", "Abayas", 6999, None, 26, "52,54,56,58", None,
     "Premium nida fabric abaya with subtle sleeve detailing."),
    ("Open Front Cape Abaya", "women", "Abayas", 7999, 6799, 14, "52,54,56,58", None,
     "Modern open-front cape style in a flowing crepe."),
    ("Ribbed Knit Top", "women", "Tops", 2299, None, 55, ADULT, None,
     "Stretchy ribbed knit top that pairs with everything."),
    ("Ruffle Sleeve Blouse", "women", "Tops", 2999, 2399, 33, ADULT, None,
     "Light blouse with romantic ruffle sleeves."),
    # ---- Children
    ("Boys Dino Print Tee", "children", "Boys Wear", 1199, None, 48, KIDS, None,
     "Fun dinosaur print on ultra-soft cotton."),
    ("Boys Denim Shorts", "children", "Boys Wear", 1799, 1499, 36, KIDS, None,
     "Hard-wearing denim shorts with an adjustable waist."),
    ("Girls Party Frock", "children", "Girls Wear", 3299, 2799, 20, KIDS, None,
     "Twirl-worthy tulle frock with a bow at the back."),
    ("Girls Cotton Kurti Set", "children", "Girls Wear", 2599, None, 27, KIDS, None,
     "Comfortable printed kurti with matching trousers."),
    ("Baby Cotton Romper", "children", "Baby Wear", 1399, None, 40, BABY, None,
     "Gentle on skin, with snap buttons for easy changes."),
    ("Baby Gift Set (3 pcs)", "children", "Baby Wear", 2999, 2499, 18, BABY, None,
     "Romper, cap and booties packed in a gift box."),
    # ---- Jewellery
    ("Pearl Drop Necklace", "jewellery", "Necklaces", 3499, None, 20, None, "Pearl & gold plating",
     "Delicate freshwater-style pearls on a gold-plated chain."),
    ("Kundan Choker Set", "jewellery", "Necklaces", 7999, 6999, 10, None, "Kundan & alloy",
     "Traditional kundan choker with matching earrings."),
    ("Gold Plated Jhumkas", "jewellery", "Earrings", 2299, None, 35, None, "Gold plated brass",
     "Classic jhumka earrings with intricate detailing."),
    ("Silver Hoop Earrings", "jewellery", "Earrings", 1799, 1499, 42, None, "Sterling silver",
     "Minimal hoops in polished sterling silver."),
    ("Glass Bangle Set (12 pcs)", "jewellery", "Bangles", 1499, None, 50, None, "Glass",
     "Colourful glass bangles, perfect for festive wear."),
    ("Gold Plated Kara Bangle", "jewellery", "Bangles", 3299, 2799, 24, None, "Gold plated brass",
     "Statement kara bangle with an engraved pattern."),
    ("Zircon Solitaire Ring", "jewellery", "Rings", 2699, None, 30, None, "Zircon & silver",
     "Sparkling zircon solitaire on a sleek band."),
    ("Adjustable Floral Ring", "jewellery", "Rings", 1299, 999, 38, None, "Alloy",
     "Adjustable open ring with a floral design."),
]

DEPT_COLORS = {
    "men": "D9E2EC",
    "women": "F3DAD3",
    "children": "FAEBC2",
    "jewellery": "E7DCC3",
}


def image_for(name: str, department: str) -> str:
    """Simple coloured placeholder image. Admin can upload real photos later."""
    return (
        f"https://placehold.co/600x800/{DEPT_COLORS[department]}/2B2B2B"
        f"?text={quote_plus(name)}"
    )


def get_or_create_user(db, name, email, password, role, phone=None, city=None, address=None):
    user = db.scalar(select(User).where(User.email == email))
    if user:
        return user
    user = User(
        name=name, email=email, password_hash=hash_password(password),
        role=role, phone=phone, city=city, address=address,
    )
    db.add(user)
    db.flush()
    return user


def run():
    db = SessionLocal()
    try:
        # ---- users
        get_or_create_user(db, "Store Admin", "admin@libaas.com", "admin123", "admin")
        ayesha = get_or_create_user(
            db, "Ayesha Khan", "ayesha@gmail.com", "pass123", "customer",
            "03001234567", "Lahore", "House 12, Street 5, Gulberg",
        )
        bilal = get_or_create_user(
            db, "Bilal Ahmed", "bilal@gmail.com", "pass123", "customer",
            "03211234567", "Karachi", "Flat 8, Block B, Clifton",
        )

        # ---- categories
        cat_ids = {}
        for dept, names in CATEGORIES.items():
            for name in names:
                slug = f"{dept}-{name.lower().replace(' ', '-')}"
                cat = db.scalar(select(Category).where(Category.slug == slug))
                if not cat:
                    cat = Category(name=name, slug=slug, department=dept)
                    db.add(cat)
                    db.flush()
                cat_ids[(dept, name)] = cat.id

        # ---- products (only when the table is empty)
        if not db.scalar(select(Product.id).limit(1)):
            for name, dept, cat, price, sale, stock, sizes, material, desc in PRODUCTS:
                db.add(Product(
                    name=name, description=desc, price=price, sale_price=sale,
                    stock=stock, department=dept, category_id=cat_ids[(dept, cat)],
                    sizes=sizes, material=material, image_url=image_for(name, dept),
                ))
            db.flush()

            # a few sample reviews so ratings show up
            products = db.scalars(select(Product).order_by(Product.id)).all()
            samples = [
                (ayesha, 5, "Lovely quality and fits perfectly."),
                (bilal, 4, "Good value for the price."),
            ]
            for product in products[::3]:
                for user, rating, comment in samples:
                    db.add(Review(product_id=product.id, user_id=user.id,
                                  rating=rating, comment=comment))

        db.commit()
        print("Seed complete.")
        print("  Admin    : admin@libaas.com / admin123")
        print("  Customer : ayesha@gmail.com / pass123")
        print("  Customer : bilal@gmail.com  / pass123")
    finally:
        db.close()


if __name__ == "__main__":
    run()