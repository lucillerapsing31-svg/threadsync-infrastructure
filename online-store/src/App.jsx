import { useState, useEffect } from 'react';

const EMPTY_FORM = {
  name: '', category_id: '', price: '', description: '',
  imageSource: '', previewUrl: '',
};

export default function App() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [cart, setCart] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [hoveredId, setHoveredId] = useState(null);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [savingCategory, setSavingCategory] = useState(false);
  const [showStockModal, setShowStockModal] = useState(false);
  const [stockProduct, setStockProduct] = useState(null);
  const [stockAdjustment, setStockAdjustment] = useState('0');
  const [savingStock, setSavingStock] = useState(false);

  // Sanitize: strip trailing slashes so we never build "//api/..."
  const apiUrl = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

  const fetchJson = async (path, opts) => {
    const res = await fetch(`${apiUrl}${path}`, opts);
    const type = res.headers.get('content-type') || '';
    if (!res.ok || !type.includes('application/json')) {
      throw new Error(`Bad response ${res.status} from ${apiUrl}${path}`);
    }
    return res.json();
  };

  const fetchProducts = () => {
    fetchJson('/api/products')
      .then(setProducts)
      .catch((err) => console.error('Failed to fetch products:', err.message));
  };

  const fetchCategories = async () => {
    try {
      const data = await fetchJson('/api/categories');
      setCategories(data);
    } catch (err) {
      console.error('Failed to fetch categories:', err.message);
    }
  };

  useEffect(() => {
    fetchProducts();
    fetchCategories();
    const interval = setInterval(fetchProducts, 5000);
    return () => clearInterval(interval);
  }, [apiUrl]);

  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, cartQuantity: item.cartQuantity + 1 } : item
        );
      }
      return [...prev, { ...product, cartQuantity: 1 }];
    });
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return alert('Your cart is empty.');
    const totalAmount = cart
      .reduce((sum, item) => sum + item.price * item.cartQuantity, 0)
      .toFixed(2);
    try {
      await fetchJson('/api/store-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cart, totalAmount }),
      });
      setCart([]);
      fetchProducts();
      alert('Order placed successfully.');
    } catch (err) {
      alert('Checkout failed: ' + err.message);
    }
  };

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const openEdit = (product) => {
    setEditingId(product.id);
    setForm({
      name: product.name,
      category_id: product.category_id ?? '',
      price: product.price,
      description: product.description || '',
      imageSource: '',
      previewUrl: product.image_url || '',
    });
    setShowForm(true);
  };

  const openStockModal = (product) => {
    setStockProduct(product);
    setStockAdjustment('0');
    setShowStockModal(true);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      alert('Please choose an image under 4 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({
        ...prev,
        imageSource: reader.result,
        previewUrl: reader.result,
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleUrlChange = (e) => {
    const url = e.target.value.trim();
    setForm((prev) => ({
      ...prev,
      imageSource: url,
      previewUrl: url,
    }));
  };

  const handleSaveProduct = async () => {
    if (!form.name || !form.price) {
      return alert('Name and Price are required.');
    }
    setUploading(true);
    try {
      const payload = {
        name: form.name,
        category_id: form.category_id ? Number(form.category_id) : null,
        price: Number(form.price),
        description: form.description,
        imageSource: form.imageSource || null,
      };

      if (editingId) {
        await fetchJson(`/api/products/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } else {
        await fetchJson('/api/products', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }
      setShowForm(false);
      setForm(EMPTY_FORM);
      fetchProducts();
    } catch (err) {
      alert('Save failed: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleAddCategory = async () => {
    const name = newCategoryName.trim();
    if (!name) return alert('Category name is required.');
    setSavingCategory(true);
    try {
      await fetchJson('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      setNewCategoryName('');
      await fetchCategories();
    } catch (err) {
      alert('Failed to add category: ' + err.message);
    } finally {
      setSavingCategory(false);
    }
  };

  const handleApplyStock = async () => {
    if (!stockProduct) return;
    const adjustment = Number(stockAdjustment);
    if (!Number.isInteger(adjustment)) {
      return alert('Adjustment must be a whole number (e.g. 10 or -2).');
    }
    const current = Number(stockProduct.quantity ?? 0);
    if (current + adjustment < 0) {
      return alert('Resulting stock cannot be negative.');
    }

    setSavingStock(true);
    try {
      await fetchJson(`/api/products/${stockProduct.id}/stock`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adjustment }),
      });
      setShowStockModal(false);
      setStockProduct(null);
      setStockAdjustment('0');
      fetchProducts();
    } catch (err) {
      alert('Stock update failed: ' + err.message);
    } finally {
      setSavingStock(false);
    }
  };

  const handleDeleteProduct = async (product) => {
    const ok = window.confirm(`Are you sure you want to delete "${product.name}"?`);
    if (!ok) return;

    try {
      await fetchJson(`/api/products/${product.id}`, { method: 'DELETE' });
      fetchProducts();
    } catch (err) {
      alert('Delete failed: ' + err.message);
    }
  };

  const totalItems = cart.reduce((sum, item) => sum + item.cartQuantity, 0);

  const filteredProducts = products.filter((p) => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
    const matchesCategory =
      categoryFilter === 'all' || String(p.category_id) === String(categoryFilter);
    return matchesSearch && matchesCategory;
  });

  return (
    <div style={styles.app}>
      <header style={styles.header}>
        <h1 style={styles.logo}>ThreadSync</h1>
        <p style={styles.tagline}>Wear the vibe. Sync the style.</p>
        <div style={styles.headerBar}>
          <div style={styles.cartBadge}>Cart: {totalItems} items</div>
          <button style={styles.adminBtn} onClick={openAdd}>Add Product</button>
          <button style={styles.adminBtn} onClick={() => setShowCategoryModal(true)}>Manage Categories</button>
        </div>
      </header>

      <div style={styles.filterBar}>
        <input
          style={styles.searchInput}
          type="text"
          placeholder="Search products by name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          style={styles.filterSelect}
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={String(c.id)}>{c.name}</option>
          ))}
        </select>
      </div>

      <main style={styles.grid}>
        {filteredProducts.length === 0 ? (
          <p style={styles.noResults}>No products found</p>
        ) : (
          filteredProducts.map((p) => (
            <div
              key={p.id}
              style={{
                ...styles.card,
                transform: hoveredId === p.id ? 'scale(1.04)' : 'scale(1)',
                boxShadow: hoveredId === p.id
                  ? '0 12px 28px rgba(142, 45, 226, 0.25)'
                  : '0 6px 20px rgba(0,0,0,0.08)',
              }}
              onMouseEnter={() => setHoveredId(p.id)}
              onMouseLeave={() => setHoveredId(null)}
            >
              <img src={p.image_url} alt={p.name} style={styles.image} />
              <span style={styles.category}>{p.category || 'Uncategorized'}</span>
              <h3 style={styles.productName}>{p.name}</h3>
              <p style={styles.price}>${p.price}</p>
              <p style={styles.stock}>In stock: {p.quantity}</p>
              <button style={styles.button} onClick={() => addToCart(p)}>Add to Cart</button>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                <button style={styles.editBtn} onClick={() => openEdit(p)}>Edit</button>
                <button style={styles.stockBtn} onClick={() => openStockModal(p)}>Stock</button>
                <button style={styles.deleteBtn} onClick={() => handleDeleteProduct(p)}>Delete</button>
              </div>
              <span style={styles.idBadge}>ID: {p.id} | Cat ID: {p.category_id ?? 'N/A'}</span>
            </div>
          ))
        )}
      </main>

      {cart.length > 0 && (
        <div style={styles.cartBar}>
          <span>Items: {totalItems}</span>
          <span>Total: ${cart.reduce((s, i) => s + i.price * i.cartQuantity, 0).toFixed(2)}</span>
          <button style={styles.checkoutBtn} onClick={handleCheckout}>Checkout</button>
        </div>
      )}

      {showForm && (
        <div style={styles.modalBg} onClick={() => !uploading && setShowForm(false)}>
          <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginTop: 0 }}>{editingId ? 'Edit Product' : 'Add New Product'}</h2>

            <label style={styles.label}>Product Name *</label>
            <input
              style={styles.input}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Fireside Fleece Hoodie"
            />

            <label style={styles.label}>Category</label>
            <select
              style={styles.input}
              value={form.category_id}
              onChange={(e) => setForm({ ...form, category_id: e.target.value })}
            >
              <option value="">Select</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>

            <label style={styles.label}>Price (USD) *</label>
            <input
              style={styles.input}
              type="number"
              step="0.01"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
            />

            <label style={styles.label}>Description</label>
            <textarea
              style={{ ...styles.input, minHeight: '60px' }}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />

            <label style={styles.label}>Product Image</label>
            <input type="file" accept="image/*" onChange={handleFileChange} style={styles.input} />
            <p style={{ margin: '0.3rem 0', fontSize: '0.85rem', color: '#888' }}>
              Or paste an image URL
            </p>
            <input
              style={styles.input}
              value={form.imageSource.startsWith('data:') ? '' : form.imageSource}
              onChange={handleUrlChange}
              placeholder="https://images.unsplash.com/..."
            />

            {form.previewUrl && (
              <img src={form.previewUrl} alt="preview" style={styles.preview} />
            )}

            <div style={{ display: 'flex', gap: '0.6rem', marginTop: '1rem' }}>
              <button style={styles.saveBtn} onClick={handleSaveProduct} disabled={uploading}>
                {uploading ? 'Uploading...' : 'Save'}
              </button>
              <button style={styles.cancelBtn} onClick={() => setShowForm(false)} disabled={uploading}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {showCategoryModal && (
        <div style={styles.modalBg} onClick={() => !savingCategory && setShowCategoryModal(false)}>
          <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginTop: 0 }}>Manage Categories</h2>

            <label style={styles.label}>New Category Name</label>
            <input
              style={styles.input}
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="e.g. Hoodies"
            />

            <div style={{ display: 'flex', gap: '0.6rem', marginTop: '1rem' }}>
              <button style={styles.saveBtn} onClick={handleAddCategory} disabled={savingCategory}>
                {savingCategory ? 'Adding...' : 'Add Category'}
              </button>
              <button style={styles.cancelBtn} onClick={() => setShowCategoryModal(false)} disabled={savingCategory}>
                Close
              </button>
            </div>

            <h3 style={{ marginTop: '1.5rem', marginBottom: '0.75rem' }}>Existing Categories</h3>
            <ul style={styles.categoryList}>
              {categories.map((c) => (
                <li key={c.id} style={styles.categoryItem}>
                  <span>{c.name}</span>
                  <span style={styles.categoryId}>ID: {c.id}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {showStockModal && stockProduct && (
        <div style={styles.modalBg} onClick={() => !savingStock && setShowStockModal(false)}>
          <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginTop: 0 }}>Adjust Stock</h2>
            <p style={{ margin: '0.25rem 0', color: '#555' }}><strong>{stockProduct.name}</strong></p>
            <p style={{ margin: '0.25rem 0 1rem', color: '#555' }}>Current stock: <strong>{stockProduct.quantity}</strong></p>

            <label style={styles.label}>Adjustment (use negative for shrinkage)</label>
            <input
              style={styles.input}
              type="number"
              step="1"
              value={stockAdjustment}
              onChange={(e) => setStockAdjustment(e.target.value)}
              placeholder="e.g. 10 or -2"
            />

            <p style={{ fontSize: '0.85rem', color: '#777', marginTop: '0.75rem' }}>
              New stock will be: {Number(stockProduct.quantity ?? 0) + (Number.isNaN(Number(stockAdjustment)) ? 0 : Number(stockAdjustment))}
            </p>

            <div style={{ display: 'flex', gap: '0.6rem', marginTop: '1rem' }}>
              <button style={styles.saveBtn} onClick={handleApplyStock} disabled={savingStock}>
                {savingStock ? 'Applying...' : 'Apply'}
              </button>
              <button style={styles.cancelBtn} onClick={() => setShowStockModal(false)} disabled={savingStock}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  app: { fontFamily: "'Segoe UI', system-ui, sans-serif", background: 'linear-gradient(135deg, #fdfbfb 0%, #ebedee 100%)', minHeight: '100vh', paddingBottom: '6rem' },
  header: { background: 'linear-gradient(90deg, #8e2de2, #ff6ec7)', padding: '2rem', textAlign: 'center', color: '#fff', borderRadius: '0 0 2rem 2rem', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' },
  logo: { fontSize: '2.5rem', margin: 0 },
  tagline: { margin: '0.5rem 0 0', fontSize: '1.1rem', opacity: 0.9 },
  headerBar: { display: 'flex', gap: '1rem', justifyContent: 'center', marginTop: '1rem', flexWrap: 'wrap' },
  cartBadge: { background: 'rgba(255,255,255,0.3)', padding: '0.4rem 1rem', borderRadius: '2rem', fontWeight: 'bold' },
  adminBtn: { padding: '0.5rem 1rem', border: 'none', borderRadius: '2rem', background: '#fff', color: '#8e2de2', fontWeight: 'bold', cursor: 'pointer' },
  filterBar: { display: 'flex', gap: '1rem', justifyContent: 'center', alignItems: 'center', padding: '1.5rem 2rem 0', maxWidth: '1200px', margin: '0 auto', flexWrap: 'wrap' },
  searchInput: { flex: '1 1 260px', maxWidth: '420px', padding: '0.75rem 1rem', borderRadius: '2rem', border: '1px solid #ddd', fontSize: '0.95rem', outline: 'none', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' },
  filterSelect: { padding: '0.75rem 1rem', borderRadius: '2rem', border: '1px solid #ddd', fontSize: '0.95rem', background: '#fff', cursor: 'pointer', minWidth: '180px', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1.5rem', padding: '2rem', maxWidth: '1200px', margin: '0 auto' },
  card: { background: '#fff', borderRadius: '1.2rem', padding: '1.2rem', textAlign: 'center', boxShadow: '0 6px 20px rgba(0,0,0,0.08)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.4rem', transition: 'transform 0.2s ease, box-shadow 0.2s ease' },
  image: { width: '100%', height: '160px', objectFit: 'cover', borderRadius: '0.8rem', marginBottom: '0.5rem' },
  category: { fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '1px', color: '#888', background: '#f0f0f0', padding: '0.2rem 0.8rem', borderRadius: '1rem' },
  productName: { margin: '0.2rem 0', fontSize: '1rem' },
  price: { fontWeight: 'bold', color: '#8e2de2', fontSize: '1.1rem', margin: 0 },
  stock: { fontSize: '0.85rem', color: '#555', margin: 0 },
  button: { marginTop: '0.4rem', padding: '0.6rem 1.2rem', border: 'none', borderRadius: '2rem', background: 'linear-gradient(90deg, #8e2de2, #ff6ec7)', color: '#fff', fontWeight: 'bold', cursor: 'pointer', fontSize: '0.9rem' },
  editBtn: { padding: '0.35rem 1rem', border: 'none', borderRadius: '2rem', background: '#f0f0f0', color: '#555', fontWeight: 'bold', cursor: 'pointer', fontSize: '0.8rem' },
  stockBtn: { padding: '0.35rem 1rem', border: 'none', borderRadius: '2rem', background: '#e8f7f1', color: '#00a37a', fontWeight: 'bold', cursor: 'pointer', fontSize: '0.8rem' },
  deleteBtn: { padding: '0.35rem 1rem', border: 'none', borderRadius: '2rem', background: '#ffecec', color: '#d63031', fontWeight: 'bold', cursor: 'pointer', fontSize: '0.8rem' },
  idBadge: { marginTop: '0.4rem', fontSize: '0.72rem', color: '#6c5ce7', background: '#f3f0ff', border: '1px solid #e0d7ff', padding: '0.2rem 0.6rem', borderRadius: '999px', fontWeight: 600 },
  noResults: { gridColumn: '1 / -1', textAlign: 'center', color: '#777', fontSize: '1.1rem', padding: '2rem 0' },
  cartBar: { position: 'fixed', bottom: 0, left: 0, right: 0, background: '#2d3436', color: '#fff', display: 'flex', justifyContent: 'space-around', alignItems: 'center', padding: '1rem 2rem', fontSize: '1.1rem' },
  checkoutBtn: { padding: '0.7rem 2rem', border: 'none', borderRadius: '2rem', background: 'linear-gradient(90deg, #00b894, #00cec9)', color: '#fff', fontWeight: 'bold', cursor: 'pointer' },
  modalBg: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '1rem', zIndex: 100 },
  modal: { background: '#fff', padding: '2rem', borderRadius: '1.2rem', width: '100%', maxWidth: '480px', maxHeight: '90vh', overflowY: 'auto' },
  label: { display: 'block', marginTop: '0.8rem', marginBottom: '0.2rem', fontSize: '0.85rem', color: '#555', fontWeight: 600 },
  input: { width: '100%', padding: '0.6rem', borderRadius: '0.5rem', border: '1px solid #ddd', boxSizing: 'border-box', fontFamily: 'inherit' },
  preview: { width: '100%', maxHeight: '200px', objectFit: 'cover', borderRadius: '0.6rem', marginTop: '0.6rem' },
  saveBtn: { padding: '0.7rem 1.5rem', border: 'none', borderRadius: '2rem', background: 'linear-gradient(90deg, #00b894, #00cec9)', color: '#fff', fontWeight: 'bold', cursor: 'pointer', flex: 1 },
  cancelBtn: { padding: '0.7rem 1.5rem', border: '1px solid #ddd', borderRadius: '2rem', background: '#fff', color: '#555', cursor: 'pointer' },
  categoryList: { listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.5rem' },
  categoryItem: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.6rem 0.8rem', background: '#f8f8fb', borderRadius: '0.6rem', border: '1px solid #eee' },
  categoryId: { fontSize: '0.75rem', color: '#888' },
};
