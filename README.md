# Libaas

An online clothing and jewellery store. Customers can browse men's, women's and children's clothing and women's jewellery, add items to a bag, check out and track orders. An admin panel manages products, orders, categories and customers, with sales charts.

Payments are **simulated**: no real money moves and card numbers are never stored.

## Live demo

- **Website:** https://libaas-store-nu.vercel.app
- **API documentation:** https://libaas-api.onrender.com/docs

The backend runs on a free plan and sleeps when idle, so the first visit can take about a minute to load. Demo accounts are listed below.

## Tech stack

| Part | Technology |
| --- | --- |
| Frontend | React 19, Vite, Tailwind CSS v4, React Router, lucide-react, sonner |
| Backend | Python 3.13, FastAPI, SQLAlchemy 2, Pydantic v2 |
| Database | MySQL 8 (managed in MySQL Workbench) |
| Security | JWT login tokens, bcrypt password hashing |

## Features

**Customers**
- Browse, search, filter (department, category, price, on sale) and sort products
- Product page with sizes, stock and customer reviews
- Bag, checkout with Cash on delivery, card or JazzCash (simulated)
- Order history, order tracking, cancel (while pending or confirmed), profile
- Reviews only from customers who bought the product, one per product
- "Keep me signed in" option on login

**Admin**
- Dashboard: sales, orders, customers, charts for 7 / 30 / 90 days, best sellers
- Orders: move through pending, confirmed, shipped, delivered, or cancel
- Products: add, edit, upload photo, hide, delete
- Categories and customers (block or unblock an account)

## Business rules

- Shipping is Rs. 250, free for orders of Rs. 5,000 or more
- Orders only move forward; cancelling returns the stock
- A product that has past orders is hidden instead of deleted
- Blocked customers cannot sign in
- Test cards: `4242 4242 4242 4242` succeeds, `4000 0000 0000 0002` is declined

## Folder structure

```
libaas-store/
  backend/
    app/
      main.py         FastAPI app, CORS, routers
      models.py       database tables (SQLAlchemy)
      schemas.py      request and response shapes (Pydantic)
      security.py     password hashing and JWT
      deps.py         current user and admin checks
      services.py     shipping, payment and cancel rules
      seed.py         sample data
      routers/        auth, products, cart, orders, reviews, admin
    uploads/          product photos
    requirements.txt
  database/           SQL script for the tables
  frontend/
    src/
      pages/          Home, Shop, ProductDetail, Cart, Checkout, Orders, admin/*
      components/     shared parts, admin layout and charts
      context/        AuthContext, CartContext
      lib/api.js      all calls to the backend
```

## Database

```mermaid
erDiagram
    users ||--o{ orders : places
    users ||--o{ cart_items : has
    users ||--o{ reviews : writes
    categories ||--o{ products : groups
    products ||--o{ cart_items : "in"
    products ||--o{ order_items : "sold as"
    products ||--o{ reviews : receives
    orders ||--|{ order_items : contains
    orders ||--|| payments : "paid by"

    users { int id PK
            string name
            string email UK
            string password_hash
            string phone
            string address
            string city
            enum role
            bool is_active }
    categories { int id PK
                 string name
                 string slug UK
                 enum department }
    products { int id PK
               string name
               decimal price
               decimal sale_price
               int stock
               enum department
               int category_id FK
               string sizes
               string image_url
               bool is_active }
    cart_items { int id PK
                 int user_id FK
                 int product_id FK
                 string size
                 int quantity }
    orders { int id PK
             int user_id FK
             enum status
             decimal total_amount
             string shipping_name
             string shipping_address
             string shipping_city }
    order_items { int id PK
                  int order_id FK
                  int product_id FK
                  string product_name
                  int quantity
                  decimal unit_price }
    payments { int id PK
               int order_id FK
               enum method
               enum status
               decimal amount
               string transaction_ref }
    reviews { int id PK
              int product_id FK
              int user_id FK
              int rating
              text comment }
```

## Setup

You need Python 3.11 or newer, Node.js 20 or newer, and MySQL 8.

### 1. Database

1. Open MySQL Workbench and create the database: `CREATE DATABASE libaas_store;`
2. Run the SQL script in the `database` folder to create the tables.

### 2. Backend

```powershell
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
```

Create `backend/.env`:

```
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=libaas_store
SECRET_KEY=any-long-random-text
CORS_ORIGINS=http://localhost:5173
```

Add sample data (safe to run twice) and start the server:

```powershell
python -m app.seed
uvicorn app.main:app --reload
```

The API runs at http://127.0.0.1:8000 and its documentation is at http://127.0.0.1:8000/docs.

Optional: add about 190 demo orders so the dashboard charts have data: `python seed_demo_orders.py`

### 3. Frontend

```powershell
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** (use `localhost`, not `127.0.0.1`).

`frontend/.env` should contain `VITE_API_URL=http://127.0.0.1:8000`.

## Deployment

| Part | Service |
| --- | --- |
| Frontend | Vercel (root directory `frontend`) |
| Backend | Render (root directory `backend`) |
| Database | TiDB Cloud Starter (MySQL compatible) |

**Backend (Render)**
- Build command: `pip install -r requirements.txt`
- Start command: `python -m app.seed && uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Environment variables: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL=true`, `SECRET_KEY`, `CORS_ORIGINS` (the Vercel address), `PYTHON_VERSION`

**Frontend (Vercel)**
- Environment variable: `VITE_API_URL` set to the Render address
- `frontend/vercel.json` sends every page to `index.html` so links like `/shop` work after a refresh

**Database**
- Run `database/schema.sql` once in the TiDB SQL editor
- The seed script adds sample data each time the backend starts and skips anything that exists

Photos uploaded through the admin panel on the free Render plan are lost when the server restarts.

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Customer | ayesha@gmail.com | pass123 |
| Customer | bilal@gmail.com | pass123 |

## Common problems

- **'vite' is not recognized**: run `npm install` inside `frontend` first.
- **Login or data fails with a network error**: check the backend is running and `CORS_ORIGINS` matches the address in your browser.
- **uvicorn cannot find the app**: run it from the `backend` folder with the virtual environment active, using `app.main:app`.
- **Photos do not show**: make sure `backend/uploads` exists.

## Author

Syed Salman Ali