import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Eye,
  MapPin,
  Minus,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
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

export default function App() {
  const [ageVerified, setAgeVerified] = useState<boolean>(() => {
    try {
      return localStorage.getItem('vpac_age_verified') === '1';
    } catch {
      return false;
    }
  });
  const [selectedCategory, setSelectedCategory] = useState<number | 'all'>('all');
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

  const spotlightProducts = useMemo(
    () => catalog.products.filter((p) => p.images.length > 0).slice(0, 4),
    [],
  );

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = catalog.products.filter((product) => {
      const matchesCategory =
        selectedCategory === 'all' || product.categoryIds.includes(selectedCategory);
      const matchesQuery =
        !q ||
        product.name.toLowerCase().includes(q) ||
        product.sku.toLowerCase().includes(q);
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

  const { shop } = catalog;

  return (
    <div>
      <div className="topbar">
        <div className="container topbar-inner">
          <span>21+ Насанд хүрэгчдэд зориулсан бүтээгдэхүүн</span>
          <span>
            60,000₮-с дээш захиалга УБ дотор үнэгүй хүргэлттэй · Утас: {shop.phone}
          </span>
        </div>
      </div>

      <header className="header">
        <div className="container header-inner">
          <a href="#top" className="brand">
            {shop.logo && <img src={shop.logo} alt={shop.name} />}
            <span>
              {shop.name}
              <span className="brand-sub">УЛААНБААТАР · АЛБАН ЁСНЫ ДЭЛГҮҮР</span>
            </span>
          </a>

          <div className="search-wrap">
            <Search size={16} className="search-icon" />
            <input
              type="search"
              className="search-input"
              placeholder="Бүтээгдэхүүн хайх (Voopoo, шингэн, шүүлтүүр...)"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <button
            type="button"
            className="cart-btn"
            onClick={() => setCartOpen(true)}
            aria-label="Сагс нээх"
          >
            <ShoppingBag size={18} />
            <span>Сагс</span>
            <span className="cart-badge">{cartCount}</span>
          </button>
        </div>
      </header>

      <main id="top">
        <section className="hero">
          <div className="container hero-grid">
            <div>
              <div className="hero-eyebrow">
                <Sparkles size={14} /> VPAC VAPE STORE · {catalog.totalCount} БҮТЭЭГДЭХҮҮН
              </div>
              <h1>Вейп төхөөрөмж, шингэн ба шүүлтүүрийн албан ёсны дэлгүүр</h1>
              <p>
                {shop.address}. {shop.deliveryRule}
              </p>
              <div className="hero-actions">
                <a href="#catalog" className="btn-primary">
                  <ShoppingBag size={16} /> Бүтээгдэхүүн үзэх
                </a>
                <a href={`tel:${shop.phone}`} className="btn-secondary">
                  <Phone size={16} /> {shop.phone}
                </a>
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
                    <div className="spotlight-price">{formatMnt(getEffectivePrice(item))}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="container features-strip">
            <div className="info-card">
              <div className="info-card-label">
                <Truck size={14} /> Хүргэлтийн нөхцөл
              </div>
              <div className="info-card-value">
                УБ 7,500₮ · 60,000₮-с дээш үнэгүй
              </div>
            </div>
            <div className="info-card">
              <div className="info-card-label">
                <MapPin size={14} /> Дэлгүүрийн хаяг
              </div>
              <div className="info-card-value">{shop.address}</div>
            </div>
            <div className="info-card">
              <div className="info-card-label">
                <Clock size={14} /> Цагийн хуваарь
              </div>
              <div className="info-card-value">{shop.hours}</div>
            </div>
            <div className="info-card">
              <div className="info-card-label">
                <ShieldCheck size={14} /> Баталгаатай төлбөр
              </div>
              <div className="info-card-value">QPay &amp; eBarimt баримт</div>
            </div>
          </div>
        </section>

        <section id="catalog" className="container">
          <div className="toolbar">
            <div className="pills" role="tablist" aria-label="Ангилал">
              <button
                type="button"
                className={`pill ${selectedCategory === 'all' ? 'active' : ''}`}
                onClick={() => setSelectedCategory('all')}
              >
                Бүгд ({catalog.totalCount})
              </button>
              {catalog.categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`pill ${selectedCategory === cat.id ? 'active' : ''}`}
                  onClick={() => setSelectedCategory(cat.id)}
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
              <option value="featured">Онцлох бүтээгдэхүүн</option>
              <option value="price-asc">Үнэ: Багаас их рүү</option>
              <option value="price-desc">Үнэ: Ихээс бага руу</option>
            </select>
          </div>

          <div className="product-grid">
            {filteredProducts.map((product) => {
              const effectivePrice = getEffectivePrice(product);
              const hasSale = product.salePrice !== null && product.salePrice < product.price;
              const imgUrl = product.images[0];

              return (
                <article key={product.id} className="card">
                  <div className="card-img-wrap" onClick={() => openQuickView(product)}>
                    {imgUrl ? (
                      <img src={imgUrl} alt={product.name} loading="lazy" />
                    ) : (
                      <div style={{ padding: 24, color: 'var(--muted)' }}>Зураггүй</div>
                    )}
                    {product.featured && <span className="badge">Онцлох</span>}
                  </div>
                  <div className="card-body">
                    <h2 className="card-title" onClick={() => openQuickView(product)}>
                      {product.name}
                    </h2>
                    <div className="card-sku">SKU: {product.sku}</div>
                    <div className="price-row">
                      <span className="price">{formatMnt(effectivePrice)}</span>
                      {hasSale && <span className="price-old">{formatMnt(product.price)}</span>}
                    </div>
                    <div className="card-actions">
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => addToCart(product)}
                      >
                        <ShoppingBag size={16} /> Сагсанд нэмэх
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => openQuickView(product)}
                        aria-label="Дэлгэрэнгүй"
                      >
                        <Eye size={16} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="status-section">
          <div className="container">
            <h2 style={{ margin: 0, fontSize: 22 }}>Захиалгын үе шат ба хүргэлт</h2>
            <p style={{ color: 'var(--muted)', margin: '6px 0 0' }}>
              {shop.paymentRule}
            </p>
            <div className="status-grid">
              {ORDER_STATUSES.slice(0, 5).map((st, idx) => (
                <div key={st.key} className="status-step">
                  <div className="status-step-num">АЛХАМ 0{idx + 1}</div>
                  <div className="status-step-title">{st.label}</div>
                  <div className="status-step-desc">{st.description}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="container footer-grid">
          <div>
            <h3>{shop.name}</h3>
            <p>{shop.address}</p>
            <p>{shop.hours}</p>
          </div>
          <div>
            <h3>Холбоо барих</h3>
            <p>Утас: {shop.phone}</p>
            <p>И-мэйл: {shop.email}</p>
          </div>
          <div>
            <h3>Сошиал сувгууд</h3>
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
      </footer>

      {activeProduct && (
        <div className="modal-backdrop" onClick={() => setActiveProduct(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <strong>Бүтээгдэхүүний дэлгэрэнгүй</strong>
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
                <div className="card-sku">SKU: {activeProduct.sku}</div>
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
                  Улаанбаатар хотод 60,000₮-с дээш үнэгүй хүргэлттэй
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
              <strong>Сагс ({cartCount})</strong>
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
                <div className="info-card" style={{ padding: 12 }}>
                  <div style={{ fontSize: 12, color: 'var(--text)' }}>
                    {remainingForFreeDelivery === 0
                      ? 'Та үнэгүй хүргэлтийн болзол хангалаа!'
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
                <p style={{ color: 'var(--muted)' }}>Таны сагс хоосон байна.</p>
              ) : (
                cart.map(({ product, quantity }) => (
                  <div key={product.id} className="cart-item">
                    {product.images[0] && <img src={product.images[0]} alt={product.name} />}
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{product.name}</div>
                      <div style={{ color: 'var(--accent)', fontWeight: 700, fontSize: 14 }}>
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
                  Хүргэлтийн бүс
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
                <span style={{ color: 'var(--muted)' }}>Хүргэлт</span>
                <span>{deliveryFee === 0 ? 'Үнэгүй' : formatMnt(deliveryFee)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                <span>Нийт дүн</span>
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
                      placeholder="Хүргэлтийн хаяг"
                      value={customerAddress}
                      onChange={(e) => setCustomerAddress(e.target.value)}
                    />
                  )}
                  <button type="submit" className="btn-primary">
                    Захиалга үүсгэх ({formatMnt(grandTotal)})
                  </button>
                </form>
              )}
              {orderSummary && (
                <div className="info-card" style={{ marginTop: 8 }}>
                  <div className="info-card-label">Захиалгын хураангуй</div>
                  <div className="info-card-value">Дугаар: {orderSummary.orderRef}</div>
                  <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 4 }}>
                    Төлөв: {orderSummary.statusLabel} · Дүн: {formatMnt(orderSummary.total)}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
                    QPay төлбөр болон eBarimt баримт нь erxes 3.0 админ тохиргоо идэвхэжсэний дараа автоматаар холбогдоно.
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      {!ageVerified && (
        <div className="modal-backdrop">
          <div className="modal" style={{ width: 'min(440px, 100%)', textAlign: 'center' }}>
            <div className="hero-eyebrow" style={{ marginBottom: 12 }}>
              21+ НАСНЫ БАТАЛГААЖУУЛАЛТ
            </div>
            <h2 style={{ margin: '0 0 10px' }}>{shop.name}</h2>
            <p style={{ color: 'var(--muted)', margin: '0 0 20px', lineHeight: 1.6 }}>
              Энэхүү цахим дэлгүүр нь 21 ба түүнээс дээш насны насанд хүрэгчдэд зориулсан бүтээгдэхүүн худалдаалдаг. Та 21 нас хүрсэн үү?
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
