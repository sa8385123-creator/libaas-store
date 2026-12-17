from datetime import datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict, EmailStr, Field


class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=6, max_length=72)
    phone: str | None = Field(default=None, max_length=20)


class ProfileUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=100)
    phone: str | None = Field(default=None, max_length=20)
    address: str | None = Field(default=None, max_length=255)
    city: str | None = Field(default=None, max_length=80)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    phone: str | None
    address: str | None
    city: str | None
    role: str
    created_at: datetime


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut
# ---------------- Shop ----------------
class CategoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    slug: str
    department: str


class ProductOut(BaseModel):
    id: int
    name: str
    description: str | None
    price: float
    sale_price: float | None
    final_price: float          # sale_price if on sale, otherwise price
    stock: int
    department: str
    category_id: int
    category_name: str
    sizes: list[str]            # empty list for jewellery
    material: str | None
    image_url: str | None
    avg_rating: float           # 0 if no reviews yet
    review_count: int


class ProductListOut(BaseModel):
    items: list[ProductOut]
    total: int
    page: int
    pages: int
# ---------------- Cart ----------------
class CartItemIn(BaseModel):
    product_id: int
    size: str = Field(default="", max_length=20)
    quantity: int = Field(default=1, ge=1, le=20)


class CartItemUpdate(BaseModel):
    quantity: int = Field(ge=1, le=20)


class CartItemOut(BaseModel):
    id: int
    product_id: int
    name: str
    image_url: str | None
    department: str
    size: str
    quantity: int
    unit_price: float
    line_total: float
    stock: int                  # how many are available right now
    in_stock: bool              # False if quantity is more than stock


class CartOut(BaseModel):
    items: list[CartItemOut]
    item_count: int             # total quantity of everything in the cart
    subtotal: float
# ---------------- Orders ----------------
class CheckoutIn(BaseModel):
    shipping_name: str = Field(min_length=2, max_length=100)
    shipping_phone: str = Field(min_length=10, max_length=20)
    shipping_address: str = Field(min_length=5, max_length=255)
    shipping_city: str = Field(min_length=2, max_length=80)
    payment_method: Literal["cod", "card", "jazzcash"]
    # Simulated payment details. They are checked but NEVER stored.
    card_number: str | None = None
    card_expiry: str | None = None      # MM/YY
    card_cvv: str | None = None
    jazzcash_number: str | None = None


class OrderItemOut(BaseModel):
    product_id: int
    product_name: str
    image_url: str | None
    size: str
    quantity: int
    unit_price: float
    line_total: float


class PaymentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    method: str
    status: str
    amount: float
    transaction_ref: str | None
    paid_at: datetime | None


class OrderOut(BaseModel):
    id: int
    status: str
    created_at: datetime
    items: list[OrderItemOut]
    items_subtotal: float
    shipping_fee: float
    total_amount: float
    shipping_name: str
    shipping_phone: str
    shipping_address: str
    shipping_city: str
    payment: PaymentOut | None
# ---------------- Reviews ----------------
class ReviewIn(BaseModel):
    rating: int = Field(ge=1, le=5)
    comment: str | None = Field(default=None, max_length=500)


class ReviewOut(BaseModel):
    id: int
    product_id: int
    user_name: str              # shown as "Ayesha K." for privacy
    rating: int
    comment: str | None
    created_at: datetime
    is_mine: bool = False

class FeaturedReviewOut(BaseModel):
    """A real customer review shown on the home page."""
    id: int
    user_name: str
    city: str | None
    rating: int
    comment: str
    product_id: int
    product_name: str
    created_at: datetime

class ReviewStatusOut(BaseModel):
    can_review: bool
    has_reviewed: bool
    reason: str | None = None
# ---------------- Admin ----------------
class CategoryIn(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    department: Literal["men", "women", "children", "jewellery"]


class ProductIn(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    description: str | None = None
    price: float = Field(gt=0)
    sale_price: float | None = Field(default=None, gt=0)
    stock: int = Field(ge=0)
    category_id: int
    sizes: str | None = Field(default=None, max_length=100)   # e.g. "S,M,L,XL"
    material: str | None = Field(default=None, max_length=80)
    image_url: str | None = Field(default=None, max_length=255)
    is_active: bool = True


class OrderStatusUpdate(BaseModel):
    status: Literal["pending", "confirmed", "shipped", "delivered", "cancelled"]


class AdminProductOut(ProductOut):
    is_active: bool


class AdminOrderOut(OrderOut):
    customer_name: str
    customer_email: str


class AdminCustomerOut(BaseModel):
    id: int
    name: str
    email: str
    phone: str | None
    city: str | None
    is_active: bool
    created_at: datetime
    order_count: int
    total_spent: float


class DailySales(BaseModel):
    date: str
    orders: int
    revenue: float


class TopProduct(BaseModel):
    product_id: int
    name: str
    units_sold: int
    revenue: float


class DepartmentSales(BaseModel):
    department: str
    units_sold: int
    revenue: float


class StatsOut(BaseModel):
    total_revenue: float
    total_orders: int
    pending_orders: int
    total_customers: int
    total_products: int
    low_stock_count: int
    recent_orders: list[AdminOrderOut]


class SalesReportOut(BaseModel):
    days: int
    daily: list[DailySales]
    top_products: list[TopProduct]
    by_department: list[DepartmentSales]