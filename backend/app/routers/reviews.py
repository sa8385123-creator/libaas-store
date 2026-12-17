from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.deps import get_current_user
from app.models import Order, OrderItem, Product, Review, User
from app.schemas import FeaturedReviewOut, ReviewIn, ReviewOut, ReviewStatusOut
router = APIRouter(tags=["Reviews"])


def short_name(full_name: str) -> str:
    parts = full_name.split()
    if len(parts) > 1:
        return f"{parts[0]} {parts[-1][0]}."
    return parts[0] if parts else "Customer"


def to_review_out(review: Review, current_user_id: int | None = None) -> ReviewOut:
    return ReviewOut(
        id=review.id,
        product_id=review.product_id,
        user_name=short_name(review.user.name),
        rating=review.rating,
        comment=review.comment,
        created_at=review.created_at,
        is_mine=current_user_id == review.user_id,
    )


def get_active_product(db: Session, product_id: int) -> Product:
    product = db.get(Product, product_id)
    if not product or not product.is_active:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Product not found")
    return product


def has_purchased(db: Session, user_id: int, product_id: int) -> bool:
    found = db.scalar(
        select(OrderItem.id)
        .join(Order, Order.id == OrderItem.order_id)
        .where(
            Order.user_id == user_id,
            OrderItem.product_id == product_id,
            Order.status != "cancelled",
        )
        .limit(1)
    )
    return found is not None

@router.get("/reviews/featured", response_model=list[FeaturedReviewOut])
def featured_reviews(limit: int = 12, db: Session = Depends(get_db)):
    """Latest real reviews with a written comment and 4 or 5 stars, for the home page."""
    limit = max(1, min(limit, 30))
    reviews = db.scalars(
        select(Review)
        .join(Product, Product.id == Review.product_id)
        .where(
            Review.rating >= 4,
            Review.comment.is_not(None),
            Review.comment != "",
            Product.is_active.is_(True),
        )
        .options(joinedload(Review.user), joinedload(Review.product))
        .order_by(Review.id.desc())
        .limit(limit)
    ).all()
    return [
        FeaturedReviewOut(
            id=r.id, user_name=short_name(r.user.name), city=r.user.city, rating=r.rating,
            comment=r.comment, product_id=r.product_id, product_name=r.product.name,
            created_at=r.created_at,
        )
        for r in reviews
    ]

@router.get("/products/{product_id}/reviews", response_model=list[ReviewOut])
def list_reviews(product_id: int, db: Session = Depends(get_db)):
    get_active_product(db, product_id)
    reviews = db.scalars(
        select(Review)
        .where(Review.product_id == product_id)
        .options(joinedload(Review.user))
        .order_by(Review.id.desc())
    ).all()
    return [to_review_out(r) for r in reviews]


@router.get("/products/{product_id}/review-status", response_model=ReviewStatusOut)
def review_status(
    product_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    get_active_product(db, product_id)
    reviewed = db.scalar(
        select(Review.id).where(Review.product_id == product_id, Review.user_id == user.id)
    )
    if reviewed:
        return ReviewStatusOut(
            can_review=False, has_reviewed=True, reason="You already reviewed this product"
        )
    if not has_purchased(db, user.id, product_id):
        return ReviewStatusOut(
            can_review=False, has_reviewed=False,
            reason="Only customers who bought this product can review it",
        )
    return ReviewStatusOut(can_review=True, has_reviewed=False)


@router.post(
    "/products/{product_id}/reviews",
    response_model=ReviewOut,
    status_code=status.HTTP_201_CREATED,
)
def add_review(
    product_id: int,
    data: ReviewIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    get_active_product(db, product_id)

    if db.scalar(
        select(Review.id).where(Review.product_id == product_id, Review.user_id == user.id)
    ):
        raise HTTPException(status.HTTP_409_CONFLICT, "You already reviewed this product")
    if not has_purchased(db, user.id, product_id):
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Only customers who bought this product can review it",
        )

    comment = data.comment.strip() if data.comment else None
    review = Review(
        product_id=product_id, user_id=user.id, rating=data.rating, comment=comment or None
    )
    db.add(review)
    db.commit()
    db.refresh(review)
    return to_review_out(review, user.id)


@router.delete("/reviews/{review_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_review(
    review_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    review = db.get(Review, review_id)
    if not review:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Review not found")
    if review.user_id != user.id and user.role != "admin":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You can only delete your own review")
    db.delete(review)
    db.commit()