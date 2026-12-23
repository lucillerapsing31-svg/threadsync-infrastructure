DROP TABLE IF EXISTS order_items CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS inventory CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS categories CASCADE;

CREATE TABLE categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL
);

CREATE TABLE products (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  category_id INTEGER REFERENCES categories(id),
  price DECIMAL(10,2) NOT NULL,
  description TEXT,
  image_url TEXT
);

CREATE TABLE inventory (
  id SERIAL PRIMARY KEY,
  product_id INTEGER UNIQUE REFERENCES products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE orders (
  id SERIAL PRIMARY KEY,
  total_amount DECIMAL(10,2),
  order_type VARCHAR(20),
  is_synced BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER,
  quantity INTEGER,
  price_at_time DECIMAL(10,2)
);

CREATE TABLE sync_log (
  id SERIAL PRIMARY KEY,
  event_type VARCHAR(50),
  details TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO categories (id, name) VALUES
  (1, 'Tees'), (2, 'Shorts'), (3, 'Jackets'), (4, 'Shoes'), (5, 'Accessories');

INSERT INTO products (id, name, category_id, price, description, image_url) VALUES
  (1, 'Cloud Nine Graphic Tee',   1, 24.99, 'Super soft cotton tee with a playful cloud print.',  'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400'),
  (2, 'Retro Stripe Tee',         1, 27.50, 'Vintage-inspired stripes for a classic look.',       'https://images.unsplash.com/photo-1503341504253-dff4815485f1?w=400'),
  (3, 'Weekend Chino Shorts',     2, 39.99, 'Stretch chino shorts perfect for sunny days.',       'https://images.unsplash.com/photo-1591195853828-11db59a44f6b?w=400'),
  (4, 'Trailblazer Cargo Shorts', 2, 44.00, 'Rugged cargo shorts with plenty of pockets.',        'https://images.unsplash.com/photo-1591195853828-11db59a44f6b?w=400'),
  (5, 'Breezy Denim Jacket',      3, 69.99, 'Lightweight denim jacket with a relaxed fit.',       'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=400'),
  (6, 'Puffer Cloud Jacket',      3, 89.50, 'Ultra-warm puffer jacket for chilly evenings.',      'https://images.unsplash.com/photo-1544923246-77307dd654cb?w=400'),
  (7, 'Everyday Canvas Sneakers', 4, 54.99, 'Comfortable canvas sneakers for all-day wear.',      'https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?w=400'),
  (8, 'Street Runner Shoes',      4, 74.00, 'Sporty street shoes with cushioned soles.',          'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400'),
  (9, 'Sunny Day Cap',            5, 19.99, 'Adjustable cap with a cheerful embroidered sun.',    'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?w=400'),
  (10,'Mini Crossbody Bag',       5, 34.50, 'Compact and stylish crossbody bag for essentials.',  'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=400');

INSERT INTO inventory (product_id, quantity) VALUES
  (1, 50), (2, 40), (3, 30), (4, 25), (5, 20),
  (6, 15), (7, 35), (8, 20), (9, 60), (10, 45);