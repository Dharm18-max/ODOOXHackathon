-- ============================================================
--  CoreInventory IMS — MySQL Schema + Seed Data
-- ============================================================

CREATE DATABASE IF NOT EXISTS coreinventory CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE coreinventory;

CREATE TABLE users (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    email      VARCHAR(255) NOT NULL UNIQUE,
    password   VARCHAR(255) NOT NULL,
    name       VARCHAR(100) NOT NULL,
    initials   VARCHAR(5)   NOT NULL,
    role       VARCHAR(20)  NOT NULL DEFAULT 'staff',
    created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE otp_tokens (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    user_id    INT          NOT NULL,
    token      VARCHAR(6)   NOT NULL,
    purpose    VARCHAR(20)  NOT NULL,
    expires_at TIMESTAMP    NOT NULL,
    used       BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE warehouses (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    active      BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE categories (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    name       VARCHAR(100) NOT NULL UNIQUE,
    created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE products (
    id            VARCHAR(10)  PRIMARY KEY,
    name          VARCHAR(200) NOT NULL,
    sku           VARCHAR(50)  NOT NULL UNIQUE,
    category_id   INT          REFERENCES categories(id) ON DELETE SET NULL,
    uom           VARCHAR(20)  NOT NULL DEFAULT 'pcs',
    stock         INT          NOT NULL DEFAULT 0,
    reorder_level INT          NOT NULL DEFAULT 10,
    warehouse_id  INT          NOT NULL,
    created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (warehouse_id) REFERENCES warehouses(id) ON DELETE RESTRICT
);

CREATE TABLE receipts (
    id         VARCHAR(20)  PRIMARY KEY,
    supplier   VARCHAR(200) NOT NULL,
    date       DATE         NOT NULL,
    status     VARCHAR(20)  NOT NULL DEFAULT 'draft',
    created_by INT          REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE receipt_items (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    receipt_id VARCHAR(20) NOT NULL,
    sku        VARCHAR(50) NOT NULL,
    qty        INT         NOT NULL,
    FOREIGN KEY (receipt_id) REFERENCES receipts(id) ON DELETE CASCADE
);

CREATE TABLE deliveries (
    id         VARCHAR(20)  PRIMARY KEY,
    customer   VARCHAR(200) NOT NULL,
    date       DATE         NOT NULL,
    status     VARCHAR(20)  NOT NULL DEFAULT 'draft',
    created_by INT          REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE delivery_items (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    delivery_id VARCHAR(20) NOT NULL,
    sku         VARCHAR(50) NOT NULL,
    qty         INT         NOT NULL,
    FOREIGN KEY (delivery_id) REFERENCES deliveries(id) ON DELETE CASCADE
);

CREATE TABLE transfers (
    id             VARCHAR(20) PRIMARY KEY,
    from_warehouse INT         NOT NULL,
    to_warehouse   INT         NOT NULL,
    date           DATE        NOT NULL,
    status         VARCHAR(20) NOT NULL DEFAULT 'draft',
    created_by     INT         REFERENCES users(id) ON DELETE SET NULL,
    created_at     TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (from_warehouse) REFERENCES warehouses(id),
    FOREIGN KEY (to_warehouse)   REFERENCES warehouses(id)
);

CREATE TABLE transfer_items (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    transfer_id VARCHAR(20) NOT NULL,
    sku         VARCHAR(50) NOT NULL,
    qty         INT         NOT NULL,
    FOREIGN KEY (transfer_id) REFERENCES transfers(id) ON DELETE CASCADE
);

CREATE TABLE adjustments (
    id         VARCHAR(20)  PRIMARY KEY,
    product_id VARCHAR(10)  NOT NULL,
    reason     VARCHAR(100) NOT NULL,
    old_qty    INT          NOT NULL,
    new_qty    INT          NOT NULL,
    note       TEXT,
    date       DATE         NOT NULL,
    created_by INT          REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id)
);

CREATE TABLE ledger (
    id           INT AUTO_INCREMENT PRIMARY KEY,
    date         DATE         NOT NULL,
    type         VARCHAR(20)  NOT NULL,
    ref          VARCHAR(20)  NOT NULL,
    product_id   VARCHAR(10),
    product_name VARCHAR(200) NOT NULL,
    qty_change   INT          NOT NULL,
    location     VARCHAR(200) NOT NULL,
    created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ── Indexes ───────────────────────
CREATE INDEX idx_products_warehouse ON products(warehouse_id);
CREATE INDEX idx_products_category  ON products(category_id);
CREATE INDEX idx_ledger_date        ON ledger(date);
CREATE INDEX idx_ledger_ref         ON ledger(ref);
CREATE INDEX idx_receipts_status    ON receipts(status);
CREATE INDEX idx_deliveries_status  ON deliveries(status);
CREATE INDEX idx_transfers_status   ON transfers(status);

-- ── Seed Data ─────────────────────
INSERT INTO warehouses (name) VALUES
  ('Main Warehouse'),('Warehouse B'),('Production Floor'),('Rack A'),('Rack B');

INSERT INTO categories (name) VALUES
  ('Raw Materials'),('Furniture'),('Electrical'),('Safety'),('Lubricants'),('Tools'),('Plumbing');

-- NOTE: Replace these password hashes before going live.
-- Admin@123  →  bcrypt hash placeholder
-- Demo@1234  →  bcrypt hash placeholder
INSERT INTO users (email, password, name, initials, role) VALUES
  ('admin@coreinventory.com','$2b$12$REPLACE_WITH_BCRYPT_HASH','Inv. Manager','IM','admin'),
  ('demo@coreinventory.com', '$2b$12$REPLACE_WITH_BCRYPT_HASH','Demo User',   'DU','viewer');

INSERT INTO products (id,name,sku,category_id,uom,stock,reorder_level,warehouse_id) VALUES
  ('P001','Steel Rods',     'STL-ROD-001',(SELECT id FROM categories WHERE name='Raw Materials'),'kg', 77,20,(SELECT id FROM warehouses WHERE name='Main Warehouse')),
  ('P002','Office Chairs',  'FRN-CHR-002',(SELECT id FROM categories WHERE name='Furniture'),   'pcs',45,10,(SELECT id FROM warehouses WHERE name='Warehouse B')),
  ('P003','Copper Wire',    'ELC-CWR-003',(SELECT id FROM categories WHERE name='Electrical'),  'm',   8,50,(SELECT id FROM warehouses WHERE name='Main Warehouse')),
  ('P004','Safety Helmets', 'SAF-HLM-004',(SELECT id FROM categories WHERE name='Safety'),      'pcs', 0,15,(SELECT id FROM warehouses WHERE name='Warehouse B')),
  ('P005','Motor Oil 5W40', 'LUB-MOT-005',(SELECT id FROM categories WHERE name='Lubricants'),  'L', 200,30,(SELECT id FROM warehouses WHERE name='Main Warehouse')),
  ('P006','Angle Grinders', 'TLS-AGR-006',(SELECT id FROM categories WHERE name='Tools'),       'pcs',12, 5,(SELECT id FROM warehouses WHERE name='Production Floor')),
  ('P007','PVC Pipes 2"',   'PLB-PVC-007',(SELECT id FROM categories WHERE name='Plumbing'),    'm',   3,20,(SELECT id FROM warehouses WHERE name='Warehouse B'));

INSERT INTO receipts (id,supplier,date,status) VALUES
  ('REC-001','MetalCo Ltd',   '2026-03-10','done'),
  ('REC-002','Furniture World','2026-03-12','ready'),
  ('REC-003','ElectroParts',  '2026-03-14','waiting'),
  ('REC-004','SafeGear Inc',  '2026-03-15','draft');

INSERT INTO receipt_items (receipt_id,sku,qty) VALUES
  ('REC-001','STL-ROD-001',100),('REC-002','FRN-CHR-002',50),
  ('REC-003','ELC-CWR-003',200),('REC-004','SAF-HLM-004',30);

INSERT INTO deliveries (id,customer,date,status) VALUES
  ('DEL-001','Acme Corp',    '2026-03-11','done'),
  ('DEL-002','BuildRight Co','2026-03-13','ready'),
  ('DEL-003','SafeWorks Ltd','2026-03-15','draft');

INSERT INTO delivery_items (delivery_id,sku,qty) VALUES
  ('DEL-001','STL-ROD-001',20),('DEL-002','FRN-CHR-002',5),('DEL-003','SAF-HLM-004',10);

INSERT INTO transfers (id,from_warehouse,to_warehouse,date,status) VALUES
  ('TRF-001',(SELECT id FROM warehouses WHERE name='Main Warehouse'),(SELECT id FROM warehouses WHERE name='Production Floor'),'2026-03-09','done'),
  ('TRF-002',(SELECT id FROM warehouses WHERE name='Warehouse B'),(SELECT id FROM warehouses WHERE name='Main Warehouse'),'2026-03-14','ready');

INSERT INTO transfer_items (transfer_id,sku,qty) VALUES
  ('TRF-001','STL-ROD-001',3),('TRF-002','FRN-CHR-002',5);

INSERT INTO adjustments (id,product_id,reason,old_qty,new_qty,note,date) VALUES
  ('ADJ-001','P001','Physical Count',80,77,'3kg damaged',   '2026-03-13'),
  ('ADJ-002','P003','Damaged Goods', 12, 8,'4m written off','2026-03-14');

INSERT INTO ledger (date,type,ref,product_id,product_name,qty_change,location) VALUES
  ('2026-03-10','Receipt',   'REC-001','P001','Steel Rods',   +100,'Main Warehouse'),
  ('2026-03-11','Delivery',  'DEL-001','P001','Steel Rods',    -20,'Main Warehouse'),
  ('2026-03-13','Adjustment','ADJ-001','P001','Steel Rods',     -3,'Main Warehouse'),
  ('2026-03-09','Transfer',  'TRF-001','P001','Steel Rods',     -3,'Main Warehouse → Production Floor'),
  ('2026-03-12','Receipt',   'REC-002','P002','Office Chairs', +50,'Warehouse B'),
  ('2026-03-13','Delivery',  'DEL-002','P002','Office Chairs',  -5,'Warehouse B'),
  ('2026-03-14','Adjustment','ADJ-002','P003','Copper Wire',    -4,'Main Warehouse');

-- ── Useful Views ──────────────────
CREATE VIEW v_stock_status AS
SELECT p.id, p.name, p.sku, c.name AS category, p.uom, p.stock, p.reorder_level,
       w.name AS warehouse,
       CASE WHEN p.stock=0 THEN 'out_of_stock'
            WHEN p.stock<=p.reorder_level THEN 'low_stock'
            ELSE 'in_stock' END AS status
FROM products p
LEFT JOIN categories c ON c.id=p.category_id
LEFT JOIN warehouses  w ON w.id=p.warehouse_id;

CREATE VIEW v_warehouse_summary AS
SELECT w.name AS warehouse,
       COUNT(p.id) AS total_products,
       COALESCE(SUM(p.stock),0) AS total_units,
       COUNT(CASE WHEN p.stock=0 THEN 1 END) AS out_of_stock,
       COUNT(CASE WHEN p.stock>0 AND p.stock<=p.reorder_level THEN 1 END) AS low_stock
FROM warehouses w
LEFT JOIN products p ON p.warehouse_id=w.id
GROUP BY w.id, w.name;
