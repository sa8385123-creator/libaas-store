-- Libaas Store database (MySQL 8)
CREATE DATABASE IF NOT EXISTS libaas_store
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE libaas_store;

CREATE TABLE users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  phone         VARCHAR(20)  NULL,
  address       VARCHAR(255) NULL,
  city          VARCHAR(80)  NULL,
  role          ENUM('customer','admin') NOT NULL DEFAULT 'customer',
  is_active     TINYINT(1) NOT NULL DEFAULT 1,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE categories (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(80)  NOT NULL,
  slug       VARCHAR(100) NOT NULL UNIQUE,
  department ENUM('men','women','children','jewellery') NOT NULL,
  UNIQUE KEY uq_category_dept_name (department, name)
) ENGINE=InnoDB;

CREATE TABLE products (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(150) NOT NULL,
  description TEXT NULL,
  price       DECIMAL(10,2) NOT NULL,
  sale_price  DECIMAL(10,2) NULL,
  stock       INT NOT NULL DEFAULT 0,
  department  ENUM('men','women','children','jewellery') NOT NULL,
  category_id INT NOT NULL,
  sizes       VARCHAR(100) NULL,      -- clothing only, e.g. 'S,M,L,XL'
  material    VARCHAR(80)  NULL,      -- jewellery only
  image_url   VARCHAR(255) NULL,
  is_active   TINYINT(1) NOT NULL DEFAULT 1,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_products_category FOREIGN KEY (category_id)
    REFERENCES categories(id) ON DELETE RESTRICT,
  CONSTRAINT chk_price CHECK (price >= 0),
  CONSTRAINT chk_stock CHECK (stock >= 0),
  CONSTRAINT chk_sale  CHECK (sale_price IS NULL OR sale_price < price),
  INDEX idx_products_department (department),
  INDEX idx_products_name (name)
) ENGINE=InnoDB;

CREATE TABLE cart_items (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT NOT NULL,
  product_id INT NOT NULL,
  size       VARCHAR(20) NOT NULL DEFAULT '',
  quantity   INT NOT NULL DEFAULT 1,
  CONSTRAINT fk_cart_user    FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE,
  CONSTRAINT fk_cart_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  CONSTRAINT chk_cart_qty CHECK (quantity > 0),
  UNIQUE KEY uq_cart_item (user_id, product_id, size)
) ENGINE=InnoDB;

CREATE TABLE orders (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  user_id          INT NOT NULL,
  status           ENUM('pending','confirmed','shipped','delivered','cancelled')
                   NOT NULL DEFAULT 'pending',
  total_amount     DECIMAL(10,2) NOT NULL,
  shipping_name    VARCHAR(100) NOT NULL,
  shipping_phone   VARCHAR(20)  NOT NULL,
  shipping_address VARCHAR(255) NOT NULL,
  shipping_city    VARCHAR(80)  NOT NULL,
  created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT,
  CONSTRAINT chk_order_total CHECK (total_amount >= 0),
  INDEX idx_orders_user (user_id),
  INDEX idx_orders_status (status)
) ENGINE=InnoDB;

CREATE TABLE order_items (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  order_id     INT NOT NULL,
  product_id   INT NOT NULL,
  product_name VARCHAR(150) NOT NULL,
  size         VARCHAR(20) NOT NULL DEFAULT '',
  quantity     INT NOT NULL,
  unit_price   DECIMAL(10,2) NOT NULL,
  CONSTRAINT fk_oi_order   FOREIGN KEY (order_id)   REFERENCES orders(id)   ON DELETE CASCADE,
  CONSTRAINT fk_oi_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT,
  CONSTRAINT chk_oi_qty CHECK (quantity > 0)
) ENGINE=InnoDB;

CREATE TABLE payments (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  order_id        INT NOT NULL UNIQUE,
  method          ENUM('cod','card','jazzcash') NOT NULL,
  status          ENUM('pending','paid','failed') NOT NULL DEFAULT 'pending',
  amount          DECIMAL(10,2) NOT NULL,
  transaction_ref VARCHAR(60) NULL,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  paid_at         DATETIME NULL,
  CONSTRAINT fk_pay_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE reviews (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  user_id    INT NOT NULL,
  rating     TINYINT NOT NULL,
  comment    VARCHAR(500) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_rev_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  CONSTRAINT fk_rev_user    FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE,
  CONSTRAINT chk_rating CHECK (rating BETWEEN 1 AND 5),
  UNIQUE KEY uq_review (user_id, product_id)
) ENGINE=InnoDB;
USE libaas_store;
SELECT id, name, email, LEFT(password_hash, 7) AS hash_start, role FROM users;
USE libaas_store;
SELECT id, name, email, LEFT(password_hash, 7) AS hash_start, role, is_active FROM users;
USE libaas_store;
SELECT department, COUNT(*) FROM products GROUP BY department;
USE libaas_store;
ALTER TABLE payments
  MODIFY status ENUM('pending','paid','failed','refunded') NOT NULL DEFAULT 'pending';
  USE libaas_store;
SHOW COLUMNS FROM payments LIKE 'status';