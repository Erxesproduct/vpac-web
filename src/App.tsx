import { useMemo, useState } from 'react';
import {
  Link,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  Home,
  Megaphone,
  Minus,
  Percent,
  Phone,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { catalog, formatMnt, getEffectivePrice } from './data/catalog';
import {
  calculateDeliveryFee,
  DELIVERY_ZONES,
  ORDER_STATUSES,
  type DeliveryZoneId,
} from './data/fulfillment';
import type { CartItem, Product } from './types';

type SortOption = 'featured' | 'price-asc' | 'price-desc';

const FREE_DELIVERY_THRESHOLD = 60000;

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product) => void;
  onQuickView: (product: Product) => void;
}

function ProductCard({ product, onAddToCart, onQuickView }: ProductCardProps) {
  const effectivePrice = getEffectivePrice(product);
  const hasSale = product.salePrice !== null && product.salePrice < product.price;
  const discountPercent = hasSale
    ? Math.round(((product.price - effectivePrice) / product.price) * 100)
    : 0;
  const imgUrl = product.images[0];

  return (
    <article className="card">
      <div className="card-img-wrap" onClick={() => onQuickView(product)}>
        {imgUrl ? (
          <img src={imgUrl} alt={product.name} loading="lazy" />
        ) : (
          <div style={{ padding: 24, color: 'var(--muted)' }}>Зураггүй</div>
        )}
        {hasSale ? (
          <span className="badge sale">-{discountPercent}% Хямдрал</span>
        ) : product.featured ? (
          <span className="badge">Онцлох</span>
        ) : null}
      </div>
      <div className="card-body">
        <h3 className="card-title" onClick={() => onQuickView(product)}>
          {product.name}
        </h3>
        <div className="price-row">
          <span className={`price ${hasSale ? 'sale-price' : ''}`}>
            {formatMnt(effectivePrice)}
          </span>
          {hasSale && <span className="price-old">{formatMnt(product.price)}</span>}
        </div>
        <div className="card-actions">
          <button
            type="button"
            className="btn-primary"
            onClick={() => onAddToCart(product)}
          >
            <ShoppingBag size={16} /> Сагслах
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => onQuickView(product)}
            aria-label="Дэлгэрэнгүй үзэх"
          >
            <Eye size={16} />
          </button>
        </div>
      </div>
    </article>
  );
}

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const [ageVerified, setAgeVerified] = useState<boolean>(() => {
    try {
      return localStorage.getItem('vpac_age_verified') === '1';
    } catch {
      return false;
    }
  });
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortOption>('featured');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [deliveryZone, setDeliveryZone] = useState<DeliveryZoneId>('ub-standard');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [orderSummary, setOrderSummary] = useState<{
    orderRef: string;
    total: number;
    statusLabel: string;
  } | null>(null);

  const selectedCategoryParam = searchParams.get('category');
  const selectedCategory: number | 'all' = selectedCategoryParam
    ? Number(selectedCategoryParam)
    : 'all';

  const spotlightProducts = useMemo(
    () => catalog.products.filter((p) => p.images.length > 0).slice(0, 4),
    [],
  );

  const discountedProducts = useMemo(
    () =>
      catalog.products.filter(
        (p) => p.salePrice !== null && p.salePrice < p.price,
      ),
    [],
  );

  const featuredProducts = useMemo(
    () => catalog.products.filter((p) => p.featured).slice(0, 8),
    [],
  );

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = catalog.products.filter((product) => {
      const matchesCategory =
        selectedCategory === 'all' || product.categoryIds.includes(selectedCategory);
      const matchesQuery =
        !q || product.name.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });

    return [...list].sort((a, b) => {
      if (sort === 'price-asc') return getEffectivePrice(a) - getEffectivePrice(b);
      if (sort === 'price-desc') return getEffectivePrice(b) - getEffectivePrice(a);
      return Number(b.featured) - Number(a.featured);
    });
  }, [selectedCategory, query, sort]);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce(
    (sum, item) => sum + getEffectivePrice(item.product) * item.quantity,
    0,
  );
  const deliveryFee = cart.length > 0 ? calculateDeliveryFee(deliveryZone, subtotal) : 0;
  const grandTotal = subtotal + deliveryFee;
  const selectedZoneObj =
    DELIVERY_ZONES.find((z) => z.id === deliveryZone) ?? DELIVERY_ZONES[0];
  const remainingForFreeDelivery = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const freeDeliveryProgress = Math.min(100, (subtotal / FREE_DELIVERY_THRESHOLD) * 100);

  function verifyAge() {
    try {
      localStorage.setItem('vpac_age_verified', '1');
    } catch {
      // ignore storage errors
    }
    setAgeVerified(true);
  }

  function openQuickView(product: Product) {
    setActiveProduct(product);
    setActiveImageIdx(0);
  }

  function addToCart(product: Product) {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i,
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    setCartOpen(true);
  }

  function updateQty(productId: number, delta: number) {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.id === productId
            ? { ...item, quantity: item.quantity + delta }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }

  function handleSearchChange(value: string) {
    setQuery(value);
    if (value.trim() && location.pathname !== '/products') {
      navigate('/products');
    }
  }

  function selectCategory(catId: number | 'all') {
    if (catId === 'all') {
      setSearchParams({});
    } else {
      setSearchParams({ category: String(catId) });
    }
  }

  const { shop } = catalog;
  const isHome = location.pathname === '/';
  const isProducts = location.pathname === '/products';
  const isAbout = location.pathname === '/about';

  return (
    <div>
      <header className="header">
        <div className="container header-inner">
          <Link to="/" className="brand">
            <img src="/vpac-logo.jpg" alt={shop.name} />
            <span>
              {shop.name}
              <span className="brand-sub">АЛБАН ЁСНЫ ЦАХИМ ДЭЛГҮҮР</span>
            </span>
          </Link>

          <nav className="header-nav" aria-label="Үндсэн цэс">
            <Link to="/" className={`nav-link ${isHome ? 'active' : ''}`}>
              <Home size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
              Нүүр
            </Link>
            <Link
              to="/products"
              className={`nav-link ${isProducts && selectedCategory === 'all' ? 'active' : ''}`}
            >
              Бүх бараа
            </Link>
            {catalog.categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/products?category=${cat.id}`}
                className={`nav-link ${
                  isProducts && selectedCategory === cat.id ? 'active' : ''
                }`}
              >
                {cat.name === 'Шүүлтүүр, дагалдах хэрэгсэл' ? 'Шүүлтүүр' : cat.name}
              </Link>
            ))}
            <Link to="/about" className={`nav-link ${isAbout ? 'active' : ''}`}>
              Бидний тухай
            </Link>
          </nav>

          <div className="search-wrap">
            <Search size={16} className="search-icon" />
            <input
              type="search"
              className="search-input"
              placeholder="Бараа хайх..."
              value={query}
              onChange={(e) => handleSearchChange(e.target.value)}
            />
          </div>

          <button
            type="button"
            className="cart-btn"
            onClick={() => setCartOpen(true)}
            aria-label="Сагс нээх"
          >
            <ShoppingBag size={17} />
            <span>Сагс</span>
            <span className="cart-badge">{cartCount}</span>
          </button>
        </div>
      </header>

      <main>
        <Routes>
          <Route
            path="/"
            element={
              <>
                <section className="hero">
                  <div className="container">
                    <div className="hero-card">
                      <div className="hero-grid">
                        <div>
                          <div className="hero-eyebrow">
                            <Sparkles size={14} /> VPAC VAPE STORE · УЛААНБААТАР
                          </div>
                          <h1>Оригинал вейп, шингэн ба дагалдах хэрэгсэл</h1>
                          <p>
                            ХУД, 18-р хороо Gerlug Vista 58/8 салбар болон онлайн захиалгаар
                            түргэн шуурхай хүргэнэ. 60,000₮-с дээш захиалгад Улаанбаатар хот
                            дотор хүргэлт үнэгүй.
                          </p>
                          <div className="hero-actions">
                            <Link to="/products" className="btn-primary">
                              Бүх бараа үзэх <ArrowRight size={16} />
                            </Link>
                            <a href={`tel:${shop.phone}`} className="btn-secondary">
                              <Phone size={16} /> {shop.phone}
                            </a>
                          </div>
                          <div className="hero-stats">
                            <div className="hero-stat">
                              <div className="hero-stat-value">{catalog.totalCount}+</div>
                              <div className="hero-stat-label">Оригинал бүтээгдэхүүн</div>
                            </div>
                            <div className="hero-stat">
                              <div className="hero-stat-value">60,000₮+</div>
                              <div className="hero-stat-label">УБ хот дотор үнэгүй</div>
                            </div>
                            <div className="hero-stat">
                              <div className="hero-stat-value">Өдөр бүр</div>
                              <div className="hero-stat-label">Gerlug Vista 58/8</div>
                            </div>
                          </div>
                        </div>

                        <div className="hero-showcase">
                          {spotlightProducts.map((item) => (
                            <div
                              key={item.id}
                              className="spotlight-card"
                              onClick={() => openQuickView(item)}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') openQuickView(item);
                              }}
                            >
                              <img src={item.images[0]} alt={item.name} />
                              <div className="spotlight-meta">
                                <div className="spotlight-name">{item.name}</div>
                                <div className="spotlight-price">
                                  {formatMnt(getEffectivePrice(item))}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </section>

                <section className="broadcast-section">
                  <div className="container broadcast-grid">
                    <div className="broadcast-card promo">
                      <div className="broadcast-tag">
                        <Megaphone size={13} /> Мэдээлэл · Хүргэлт
                      </div>
                      <h3 className="broadcast-title">Өглөө 09:00 хүртэлх захиалга өдөртөө хүргэгдэнэ</h3>
                      <p className="broadcast-desc">
                        60,000₮-с дээш худалдан авалт УБ хот дотор үнэгүй хүргэлттэй.
                        Бусад захиалга 7,500₮.
                      </p>
                    </div>
                    <div className="broadcast-card">
                      <div className="broadcast-tag">
                        <Megaphone size={13} /> Салбар дэлгүүр
                      </div>
                      <h3 className="broadcast-title">Gerlug Vista 58/8 — Өдөр бүр нээлттэй</h3>
                      <p className="broadcast-desc">
                        Даваа–Баасан 10:00–20:00, Бямба–Ням 10:00–19:00 цагийн хооронд
                        дэлгүүрээс шууд очиж авах боломжтой.
                      </p>
                    </div>
                  </div>
                </section>

                {discountedProducts.length > 0 && (
                  <section className="section">
                    <div className="container">
                      <div className="section-header">
                        <div>
                          <h2>
                            <Percent
                              size={20}
                              style={{ verticalAlign: 'middle', color: 'var(--sale)', marginRight: 6 }}
                            />
                            Хямдралтай бараа
                          </h2>
                          <p className="section-sub">Онцгой үнээр санал болгож буй бүтээгдэхүүнүүд</p>
                        </div>
                        <Link to="/products" className="btn-secondary">
                          Бүгдийг үзэх <ArrowRight size={15} />
                        </Link>
                      </div>
                      <div className="product-grid">
                        {discountedProducts.map((product) => (
                          <ProductCard
                            key={product.id}
                            product={product}
                            onAddToCart={addToCart}
                            onQuickView={openQuickView}
                          />
                        ))}
                      </div>
                    </div>
                  </section>
                )}

                <section className="section">
                  <div className="container">
                    <div className="section-header">
                      <div>
                        <h2>Онцлох бүтээгдэхүүн</h2>
                        <p className="section-sub">Хэрэглэгчдийн хамгийн их сонгодог загварууд</p>
                      </div>
                      <Link to="/products" className="btn-primary">
                        Бүх {catalog.totalCount} бараа <ArrowRight size={15} />
                      </Link>
                    </div>
                    <div className="product-grid">
                      {featuredProducts.map((product) => (
                        <ProductCard
                          key={product.id}
                          product={product}
                          onAddToCart={addToCart}
                          onQuickView={openQuickView}
                        />
                      ))}
                    </div>
                  </div>
                </section>
              </>
            }
          />

          <Route
            path="/products"
            element={
              <section className="section" style={{ paddingTop: 28 }}>
                <div className="container">
                  <div className="section-header">
                    <div>
                      <h2>Бүтээгдэхүүний жагсаалт</h2>
                      <p className="section-sub">
                        Нийт {filteredProducts.length} бүтээгдэхүүн харагдаж байна
                      </p>
                    </div>
                  </div>

                  <div className="toolbar">
                    <div className="pills" role="tablist" aria-label="Ангилал">
                      <button
                        type="button"
                        className={`pill ${selectedCategory === 'all' ? 'active' : ''}`}
                        onClick={() => selectCategory('all')}
                      >
                        Бүгд ({catalog.totalCount})
                      </button>
                      {catalog.categories.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          className={`pill ${selectedCategory === cat.id ? 'active' : ''}`}
                          onClick={() => selectCategory(cat.id)}
                        >
                          {cat.name} ({cat.count})
                        </button>
                      ))}
                    </div>

                    <select
                      className="select"
                      aria-label="Эрэмбэлэх"
                      value={sort}
                      onChange={(e) => setSort(e.target.value as SortOption)}
                    >
                      <option value="featured">Онцлох дарааллаар</option>
                      <option value="price-asc">Үнэ: Багаас их рүү</option>
                      <option value="price-desc">Үнэ: Ихээс бага руу</option>
                    </select>
                  </div>

                  <div className="product-grid">
                    {filteredProducts.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        onAddToCart={addToCart}
                        onQuickView={openQuickView}
                      />
                    ))}
                  </div>
                </div>
              </section>
            }
          />
          <Route
            path="/about"
            element={
              <section className="section" style={{ paddingTop: 32 }}>
                <div className="container">
                  <div className="hero-card" style={{ marginBottom: 24 }}>
                    <div className="hero-eyebrow">БИДНИЙ ТУХАЙ</div>
                    <h1 style={{ margin: '0 0 12px', fontSize: 'clamp(26px, 3.2vw, 38px)' }}>
                      {shop.name} — Албан ёсны вейп дэлгүүр
                    </h1>
                    <p style={{ margin: 0, color: 'var(--muted)', maxWidth: '70ch', lineHeight: 1.7 }}>
                      VPAC VAPE STORE нь Улаанбаатар хотод оригинал вейп төхөөрөмж, шингэн болон
                      шүүлтүүр, дагалдах хэрэгслийг баталгаатай чанартайгаар хэрэглэгчдэдээ хүргэдэг
                      албан ёсны дэлгүүр юм.
                    </p>
                  </div>

                  <div className="about-grid">
                    <div className="about-card">
                      <h3>Дэлгүүрийн хаяг</h3>
                      <p>{shop.address}</p>
                      <p style={{ marginTop: 8 }}>{shop.hours}</p>
                    </div>
                    <div className="about-card">
                      <h3>Хүргэлтийн нөхцөл</h3>
                      <p>
                        Улаанбаатар хот дотор хүргэлтийн төлбөр 7,500₮. 60,000₮-с дээш захиалгад
                        хүргэлт үнэгүй. Өглөө 09:00 цагаас өмнө баталгаажсан захиалга тухайн өдөртөө
                        хүргэгдэнэ.
                      </p>
                    </div>
                    <div className="about-card">
                      <h3>Холбоо барих</h3>
                      <p>Утас: {shop.phone}</p>
                      <p>И-мэйл: {shop.email}</p>
                      <div className="social-links" style={{ marginTop: 14 }}>
                        <a href={shop.socials.facebook} target="_blank" rel="noreferrer" className="social-link">
                          Facebook
                        </a>
                        <a href={shop.socials.instagram} target="_blank" rel="noreferrer" className="social-link">
                          Instagram
                        </a>
                        <a href={shop.socials.youtube} target="_blank" rel="noreferrer" className="social-link">
                          YouTube
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            }
          />
        </Routes>
      </main>

      <footer className="footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <div className="footer-brand">
                <img src="/vpac-logo.jpg" alt={shop.name} />
                <div>
                  <h3 style={{ margin: 0, fontSize: 17 }}>{shop.name}</h3>
                  <span style={{ fontSize: 12, color: 'var(--muted)' }}>
                    АЛБАН ЁСНЫ ЦАХИМ ДЭЛГҮҮР
                  </span>
                </div>
              </div>
              <p style={{ margin: '0 0 8px', lineHeight: 1.6 }}>
                Оригинал вейп төхөөрөмж, шингэн, шүүлтүүр ба дагалдах хэрэгслийн албан ёсны
                худалдаа.
              </p>
            </div>
            <div>
              <h3>Цэс</h3>
              <div className="footer-links">
                <Link to="/">Нүүр</Link>
                <Link to="/products">Бүх бараа</Link>
                {catalog.categories.map((cat) => (
                  <Link key={cat.id} to={`/products?category=${cat.id}`}>
                    {cat.name}
                  </Link>
                ))}
                <Link to="/about">Бидний тухай</Link>
              </div>
            </div>
            <div>
              <h3>Дэлгүүрийн хаяг</h3>
              <p style={{ margin: '0 0 8px', lineHeight: 1.6 }}>{shop.address}</p>
              <p style={{ margin: 0, lineHeight: 1.6 }}>{shop.hours}</p>
            </div>
            <div>
              <h3>Холбоо барих</h3>
              <p style={{ margin: '0 0 6px' }}>Утас: {shop.phone}</p>
              <p style={{ margin: '0 0 12px' }}>И-мэйл: {shop.email}</p>
              <div className="social-links">
                <a href={shop.socials.facebook} target="_blank" rel="noreferrer" className="social-link">
                  Facebook
                </a>
                <a href={shop.socials.instagram} target="_blank" rel="noreferrer" className="social-link">
                  Instagram
                </a>
                <a href={shop.socials.youtube} target="_blank" rel="noreferrer" className="social-link">
                  YouTube
                </a>
              </div>
            </div>
          </div>
          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} {shop.name}. Бүх эрх хуулиар хамгаалагдсан.</span>
            <span>21+ Насанд хүрэгчдэд зориулсан бүтээгдэхүүн</span>
          </div>
        </div>
      </footer>

      {activeProduct && (
        <div className="modal-backdrop" onClick={() => setActiveProduct(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <strong>Бүтээгдэхүүний мэдээлэл</strong>
              <button
                type="button"
                className="qty-btn"
                onClick={() => setActiveProduct(null)}
                aria-label="Хаах"
              >
                <X size={16} />
              </button>
            </div>
            <div className="modal-grid">
              <div>
                {activeProduct.images[activeImageIdx] && (
                  <img
                    src={activeProduct.images[activeImageIdx]}
                    alt={activeProduct.name}
                    className="modal-main-img"
                  />
                )}
                {activeProduct.images.length > 1 && (
                  <div className="thumbs">
                    {activeProduct.images.map((url, idx) => (
                      <img
                        key={url}
                        src={url}
                        alt={`${activeProduct.name} ${idx + 1}`}
                        className={`thumb ${idx === activeImageIdx ? 'active' : ''}`}
                        onClick={() => setActiveImageIdx(idx)}
                      />
                    ))}
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <h2 style={{ margin: 0 }}>{activeProduct.name}</h2>
                <div className="price" style={{ fontSize: 24 }}>
                  {formatMnt(getEffectivePrice(activeProduct))}
                </div>
                {activeProduct.shortDescription && (
                  <p style={{ color: 'var(--muted)', margin: 0, lineHeight: 1.6 }}>
                    {activeProduct.shortDescription}
                  </p>
                )}
                <div style={{ fontSize: 13, color: 'var(--muted)' }}>
                  <CheckCircle2 size={14} style={{ verticalAlign: 'middle', color: 'var(--success)' }} />{' '}
                  60,000₮-с дээш захиалга Улаанбаатар хот дотор үнэгүй хүргэлттэй
                </div>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => {
                    addToCart(activeProduct);
                    setActiveProduct(null);
                  }}
                >
                  <ShoppingBag size={16} /> Сагсанд нэмэх
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {cartOpen && (
        <div className="drawer-backdrop" onClick={() => setCartOpen(false)}>
          <aside className="drawer" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <strong>Миний сагс ({cartCount})</strong>
              <button
                type="button"
                className="qty-btn"
                onClick={() => setCartOpen(false)}
                aria-label="Хаах"
              >
                <X size={16} />
              </button>
            </div>
            <div className="drawer-body">
              {cart.length > 0 && deliveryZone === 'ub-standard' && (
                <div className="info-card">
                  <div style={{ fontSize: 13, fontWeight: 600 }}>
                    {remainingForFreeDelivery === 0
                      ? 'Таны захиалга үнэгүй хүргэлтийн болзол хангалаа!'
                      : `Үнэгүй хүргэлт авахад ${formatMnt(remainingForFreeDelivery)} дутуу байна`}
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${freeDeliveryProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {cart.length === 0 ? (
                <p style={{ color: 'var(--muted)' }}>Таны сагс одоогоор хоосон байна.</p>
              ) : (
                cart.map(({ product, quantity }) => (
                  <div key={product.id} className="cart-item">
                    {product.images[0] && <img src={product.images[0]} alt={product.name} />}
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{product.name}</div>
                      <div style={{ color: 'var(--accent-strong)', fontWeight: 700, fontSize: 14 }}>
                        {formatMnt(getEffectivePrice(product))}
                      </div>
                      <div className="qty-controls">
                        <button
                          type="button"
                          className="qty-btn"
                          onClick={() => updateQty(product.id, -1)}
                          aria-label="Хасах"
                        >
                          <Minus size={14} />
                        </button>
                        <span>{quantity}</span>
                        <button
                          type="button"
                          className="qty-btn"
                          onClick={() => updateQty(product.id, 1)}
                          aria-label="Нэмэх"
                        >
                          <Plus size={14} />
                        </button>
                        <button
                          type="button"
                          className="qty-btn"
                          onClick={() => updateQty(product.id, -quantity)}
                          aria-label="Устгах"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="drawer-footer">
              <div>
                <label
                  htmlFor="delivery-zone-select"
                  style={{ display: 'block', fontSize: 12, color: 'var(--muted)', marginBottom: 6 }}
                >
                  Хүргэлтийн сонголт
                </label>
                <select
                  id="delivery-zone-select"
                  className="select"
                  style={{ width: '100%' }}
                  value={deliveryZone}
                  onChange={(e) => setDeliveryZone(e.target.value as DeliveryZoneId)}
                >
                  {DELIVERY_ZONES.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.title} ({z.fee === 0 ? 'Үнэгүй' : formatMnt(z.fee)})
                    </option>
                  ))}
                </select>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
                  {selectedZoneObj.eta}
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                <span style={{ color: 'var(--muted)' }}>Барааны дүн</span>
                <span>{formatMnt(subtotal)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                <span style={{ color: 'var(--muted)' }}>Хүргэлтийн төлбөр</span>
                <span>{deliveryFee === 0 ? 'Үнэгүй' : formatMnt(deliveryFee)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800 }}>
                <span>Нийт төлөх дүн</span>
                <span>{formatMnt(grandTotal)}</span>
              </div>
              {cart.length > 0 && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const orderRef = `VPAC-${Date.now().toString().slice(-6)}`;
                    const pendingStatus = ORDER_STATUSES[0];
                    setOrderSummary({
                      orderRef,
                      total: grandTotal,
                      statusLabel: pendingStatus.label,
                    });
                    setCart([]);
                  }}
                  style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 }}
                >
                  <input
                    type="tel"
                    required
                    className="select"
                    placeholder="Утасны дугаар (жишээ: 99112233)"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                  />
                  {deliveryZone === 'ub-standard' && (
                    <input
                      type="text"
                      required
                      className="select"
                      placeholder="Хүргүүлэх хаяг"
                      value={customerAddress}
                      onChange={(e) => setCustomerAddress(e.target.value)}
                    />
                  )}
                  <button type="submit" className="btn-primary">
                    Захиалга баталгаажуулах ({formatMnt(grandTotal)})
                  </button>
                </form>
              )}
              {orderSummary && (
                <div className="info-card" style={{ marginTop: 8 }}>
                  <div className="info-card-label">Захиалга бүртгэгдлээ</div>
                  <div className="info-card-value">Дугаар: {orderSummary.orderRef}</div>
                  <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 4 }}>
                    Төлөв: {orderSummary.statusLabel} · Дүн: {formatMnt(orderSummary.total)}
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      {!ageVerified && (
        <div className="modal-backdrop">
          <div className="modal" style={{ width: 'min(420px, 100%)', textAlign: 'center' }}>
            <img
              src="/vpac-logo.jpg"
              alt={shop.name}
              style={{ width: 64, height: 64, borderRadius: 14, marginBottom: 12 }}
            />
            <h2 style={{ margin: '0 0 8px' }}>21+ Насны баталгаажуулалт</h2>
            <p style={{ color: 'var(--muted)', margin: '0 0 20px', lineHeight: 1.6 }}>
              Энэхүү цахим дэлгүүр нь 21 ба түүнээс дээш насны хэрэглэгчдэд зориулагдсан.
              Та 21 нас хүрсэн үү?
            </p>
            <button type="button" className="btn-primary" style={{ width: '100%' }} onClick={verifyAge}>
              Тийм, би 21+ настай
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
