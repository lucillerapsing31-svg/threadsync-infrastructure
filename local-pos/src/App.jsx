import { useState, useEffect } from 'react';

export default function App() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [showSyncLog, setShowSyncLog] = useState(false);
  const [syncLogs, setSyncLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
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

  useEffect(() => {
    fetchProducts();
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
      await fetchJson('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cart, totalAmount }),
      });
      setCart([]);
      fetchProducts();
      alert('Local sale completed.');
    } catch (err) {
      alert('Checkout failed: ' + err.message);
    }
  };

  const openSyncLog = async () => {
    setShowSyncLog(true);
    setLoadingLogs(true);
    try {
      const data = await fetchJson('/api/sync-log');
      setSyncLogs(data);
    } catch (err) {
      alert('Failed to load sync log: ' + err.message);
    } finally {
      setLoadingLogs(false);
    }
  };

  const totalItems = cart.reduce((sum, item) => sum + item.cartQuantity, 0);

  return (
    <div style={styles.app}>
      <header style={styles.header}>
        <h1 style={styles.logo}>ThreadSync POS</h1>
        <p style={styles.tagline}>In-store point of sale</p>
        <div style={styles.headerActions}>
          <div style={styles.cartBadge}>Cart: {totalItems} items</div>
          <button style={styles.logBtn} onClick={openSyncLog}>View Sync Log</button>
        </div>
      </header>

      <main style={styles.grid}>
        {products.map((p) => (
          <div key={p.id} style={styles.card}>
            <img src={p.image_url} alt={p.name} style={styles.image} />
            <span style={styles.category}>{p.category || 'Uncategorized'}</span>
            <h3 style={styles.productName}>{p.name}</h3>
            <p style={styles.price}>${p.price}</p>
            <p style={styles.stock}>In stock: {p.quantity}</p>
            <button style={styles.button} onClick={() => addToCart(p)}>Add to Cart</button>
          </div>
        ))}
      </main>

      {cart.length > 0 && (
        <div style={styles.cartBar}>
          <span>Items: {totalItems}</span>
          <span>Total: ${cart.reduce((s, i) => s + i.price * i.cartQuantity, 0).toFixed(2)}</span>
          <button style={styles.checkoutBtn} onClick={handleCheckout}>Checkout</button>
        </div>
      )}

      {showSyncLog && (
        <div style={styles.modalBg} onClick={() => setShowSyncLog(false)}>
          <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginTop: 0 }}>Sync Log (Latest 50)</h2>
            {loadingLogs ? (
              <p>Loading...</p>
            ) : syncLogs.length === 0 ? (
              <p>No sync events yet.</p>
            ) : (
              <div style={styles.logList}>
                {syncLogs.map((log) => (
                  <div key={log.id} style={styles.logItem}>
                    <div style={styles.logMeta}>
                      <strong>{log.event_type}</strong>
                      <span style={styles.logTime}>{new Date(log.created_at).toLocaleString()}</span>
                    </div>
                    <div style={styles.logDetails}>{log.details}</div>
                  </div>
                ))}
              </div>
            )}
            <div style={{ marginTop: '1rem', textAlign: 'right' }}>
              <button style={styles.closeBtn} onClick={() => setShowSyncLog(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  app: { fontFamily: "'Segoe UI', system-ui, sans-serif", background: 'linear-gradient(135deg, #fdfbfb 0%, #ebedee 100%)', minHeight: '100vh', paddingBottom: '6rem' },
  header: { background: 'linear-gradient(90deg, #2d3436, #636e72)', padding: '2rem', textAlign: 'center', color: '#fff', borderRadius: '0 0 2rem 2rem', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' },
  logo: { fontSize: '2.5rem', margin: 0 },
  tagline: { margin: '0.5rem 0 0', fontSize: '1.1rem', opacity: 0.9 },
  headerActions: { display: 'flex', gap: '0.75rem', justifyContent: 'center', alignItems: 'center', marginTop: '1rem', flexWrap: 'wrap' },
  cartBadge: { display: 'inline-block', background: 'rgba(255,255,255,0.3)', padding: '0.4rem 1rem', borderRadius: '2rem', fontWeight: 'bold' },
  logBtn: { padding: '0.45rem 1rem', border: 'none', borderRadius: '2rem', background: '#fff', color: '#2d3436', fontWeight: 'bold', cursor: 'pointer' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1.5rem', padding: '2rem', maxWidth: '1200px', margin: '0 auto' },
  card: { background: '#fff', borderRadius: '1.2rem', padding: '1.2rem', textAlign: 'center', boxShadow: '0 6px 20px rgba(0,0,0,0.08)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.4rem' },
  image: { width: '100%', height: '160px', objectFit: 'cover', borderRadius: '0.8rem', marginBottom: '0.5rem' },
  category: { fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '1px', color: '#888', background: '#f0f0f0', padding: '0.2rem 0.8rem', borderRadius: '1rem' },
  productName: { margin: '0.2rem 0', fontSize: '1rem' },
  price: { fontWeight: 'bold', color: '#ff6b6b', fontSize: '1.1rem', margin: 0 },
  stock: { fontSize: '0.85rem', color: '#555', margin: 0 },
  button: { marginTop: '0.4rem', padding: '0.6rem 1.2rem', border: 'none', borderRadius: '2rem', background: 'linear-gradient(90deg, #48dbfb, #0abde3)', color: '#fff', fontWeight: 'bold', cursor: 'pointer', fontSize: '0.9rem' },
  cartBar: { position: 'fixed', bottom: 0, left: 0, right: 0, background: '#2d3436', color: '#fff', display: 'flex', justifyContent: 'space-around', alignItems: 'center', padding: '1rem 2rem', fontSize: '1.1rem' },
  checkoutBtn: { padding: '0.7rem 2rem', border: 'none', borderRadius: '2rem', background: 'linear-gradient(90deg, #00b894, #00cec9)', color: '#fff', fontWeight: 'bold', cursor: 'pointer' },
  modalBg: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '1rem', zIndex: 100 },
  modal: { background: '#fff', padding: '1.5rem', borderRadius: '1rem', width: '100%', maxWidth: '700px', maxHeight: '85vh', overflowY: 'auto' },
  logList: { display: 'flex', flexDirection: 'column', gap: '0.75rem' },
  logItem: { border: '1px solid #eee', borderRadius: '0.75rem', padding: '0.75rem', background: '#fafafa' },
  logMeta: { display: 'flex', justifyContent: 'space-between', gap: '1rem', marginBottom: '0.25rem', flexWrap: 'wrap' },
  logTime: { color: '#777', fontSize: '0.85rem' },
  logDetails: { color: '#444', fontSize: '0.9rem' },
  closeBtn: { padding: '0.6rem 1.2rem', border: '1px solid #ddd', borderRadius: '2rem', background: '#fff', color: '#555', cursor: 'pointer' },
};
