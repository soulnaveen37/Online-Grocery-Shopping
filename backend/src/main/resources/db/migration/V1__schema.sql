-- FreshCart schema. Written to run on both MySQL 8.4 and H2 (MODE=MySQL).

CREATE TABLE users (
    id            BIGINT       NOT NULL AUTO_INCREMENT,
    name          VARCHAR(100) NOT NULL,
    email         VARCHAR(255) NOT NULL,
    password_hash VARCHAR(100) NULL,
    phone         VARCHAR(20)  NULL,
    role          VARCHAR(20)  NOT NULL,
    provider      VARCHAR(20)  NOT NULL,
    provider_id   VARCHAR(255) NULL,
    avatar_url    VARCHAR(500) NULL,
    created_at    DATETIME(6)  NOT NULL,
    updated_at    DATETIME(6)  NOT NULL,
    CONSTRAINT pk_users PRIMARY KEY (id),
    CONSTRAINT uk_users_email UNIQUE (email)
);

CREATE TABLE user_addresses (
    id         BIGINT       NOT NULL AUTO_INCREMENT,
    user_id    BIGINT       NOT NULL,
    line1      VARCHAR(200) NOT NULL,
    line2      VARCHAR(200) NULL,
    city       VARCHAR(100) NOT NULL,
    state      VARCHAR(100) NOT NULL,
    pincode    VARCHAR(10)  NOT NULL,
    country    VARCHAR(100) NOT NULL,
    updated_at DATETIME(6)  NOT NULL,
    CONSTRAINT pk_user_addresses PRIMARY KEY (id),
    CONSTRAINT uk_user_addresses_user UNIQUE (user_id),
    CONSTRAINT fk_user_addresses_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE categories (
    id         BIGINT       NOT NULL AUTO_INCREMENT,
    name       VARCHAR(100) NOT NULL,
    slug       VARCHAR(120) NOT NULL,
    icon       VARCHAR(50)  NOT NULL,
    sort_order INT          NOT NULL DEFAULT 0,
    CONSTRAINT pk_categories PRIMARY KEY (id),
    CONSTRAINT uk_categories_slug UNIQUE (slug)
);

CREATE TABLE products (
    id          BIGINT        NOT NULL AUTO_INCREMENT,
    category_id BIGINT        NOT NULL,
    name        VARCHAR(150)  NOT NULL,
    slug        VARCHAR(180)  NOT NULL,
    description VARCHAR(2000) NOT NULL,
    price       DECIMAL(10,2) NOT NULL,
    mrp         DECIMAL(10,2) NOT NULL,
    unit        VARCHAR(40)   NOT NULL,
    stock       INT           NOT NULL,
    image_url   VARCHAR(500)  NOT NULL,
    active      BOOLEAN       NOT NULL DEFAULT TRUE,
    featured    BOOLEAN       NOT NULL DEFAULT FALSE,
    version     BIGINT        NOT NULL DEFAULT 0,
    created_at  DATETIME(6)   NOT NULL,
    updated_at  DATETIME(6)   NOT NULL,
    CONSTRAINT pk_products PRIMARY KEY (id),
    CONSTRAINT uk_products_slug UNIQUE (slug),
    CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories (id)
);
CREATE INDEX idx_products_category ON products (category_id);
CREATE INDEX idx_products_active_featured ON products (active, featured);

CREATE TABLE cart_items (
    id         BIGINT      NOT NULL AUTO_INCREMENT,
    user_id    BIGINT      NOT NULL,
    product_id BIGINT      NOT NULL,
    quantity   INT         NOT NULL,
    created_at DATETIME(6) NOT NULL,
    CONSTRAINT pk_cart_items PRIMARY KEY (id),
    CONSTRAINT uk_cart_items_user_product UNIQUE (user_id, product_id),
    CONSTRAINT fk_cart_items_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_cart_items_product FOREIGN KEY (product_id) REFERENCES products (id)
);
CREATE INDEX idx_cart_items_user ON cart_items (user_id);

CREATE TABLE orders (
    id             BIGINT        NOT NULL AUTO_INCREMENT,
    order_number   VARCHAR(40)   NOT NULL,
    user_id        BIGINT        NOT NULL,
    status         VARCHAR(30)   NOT NULL,
    payment_method VARCHAR(10)   NOT NULL,
    payment_ref    VARCHAR(100)  NULL,
    subtotal       DECIMAL(10,2) NOT NULL,
    delivery_fee   DECIMAL(10,2) NOT NULL,
    total          DECIMAL(10,2) NOT NULL,
    address_line1  VARCHAR(200)  NOT NULL,
    address_line2  VARCHAR(200)  NULL,
    city           VARCHAR(100)  NOT NULL,
    state          VARCHAR(100)  NOT NULL,
    pincode        VARCHAR(10)   NOT NULL,
    country        VARCHAR(100)  NOT NULL,
    phone          VARCHAR(20)   NOT NULL,
    created_at     DATETIME(6)   NOT NULL,
    updated_at     DATETIME(6)   NOT NULL,
    CONSTRAINT pk_orders PRIMARY KEY (id),
    CONSTRAINT uk_orders_number UNIQUE (order_number),
    CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users (id)
);
CREATE INDEX idx_orders_user ON orders (user_id);
CREATE INDEX idx_orders_status ON orders (status);
CREATE INDEX idx_orders_created ON orders (created_at);

CREATE TABLE order_items (
    id         BIGINT        NOT NULL AUTO_INCREMENT,
    order_id   BIGINT        NOT NULL,
    product_id BIGINT        NOT NULL,
    name       VARCHAR(150)  NOT NULL,
    image_url  VARCHAR(500)  NOT NULL,
    unit       VARCHAR(40)   NOT NULL,
    price      DECIMAL(10,2) NOT NULL,
    quantity   INT           NOT NULL,
    line_total DECIMAL(10,2) NOT NULL,
    CONSTRAINT pk_order_items PRIMARY KEY (id),
    CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
    CONSTRAINT fk_order_items_product FOREIGN KEY (product_id) REFERENCES products (id)
);
CREATE INDEX idx_order_items_order ON order_items (order_id);

CREATE TABLE order_status_history (
    id         BIGINT      NOT NULL AUTO_INCREMENT,
    order_id   BIGINT      NOT NULL,
    status     VARCHAR(30) NOT NULL,
    changed_at DATETIME(6) NOT NULL,
    CONSTRAINT pk_order_status_history PRIMARY KEY (id),
    CONSTRAINT fk_order_status_history_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE
);
CREATE INDEX idx_order_status_history_order ON order_status_history (order_id);

CREATE TABLE messages (
    id         BIGINT        NOT NULL AUTO_INCREMENT,
    name       VARCHAR(100)  NOT NULL,
    email      VARCHAR(255)  NOT NULL,
    subject    VARCHAR(200)  NOT NULL,
    body       VARCHAR(5000) NOT NULL,
    is_read    BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at DATETIME(6)   NOT NULL,
    CONSTRAINT pk_messages PRIMARY KEY (id)
);
CREATE INDEX idx_messages_created ON messages (created_at);
