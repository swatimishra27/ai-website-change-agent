import { useState } from 'react';
import './Products.css';

const products = [
  { id: 'yirg', name: 'Yirgacheffe', origin: 'Ethiopia', notes: ['Jasmine', 'Lemon', 'Honey'], price: 699, img: 'product-yirg.jpg', pos: '50% 45%', alt: 'Pour-over coffee being brewed', badge: 'Bestseller' },
  { id: 'huila', name: 'Huila Reserve', origin: 'Colombia', notes: ['Caramel', 'Red apple', 'Cocoa'], price: 649, img: 'product-huila.jpg', pos: '50% 45%', alt: 'Cappuccino with cocoa dusting' },
  { id: 'antigua', name: 'Antigua Dark', origin: 'Guatemala', notes: ['Dark choc', 'Toasted nut', 'Spice'], price: 679, img: 'product-antigua.jpg', pos: '50% 60%', alt: 'Espresso pouring into a dark cup', badge: 'New' },
  { id: 'house', name: 'House Blend', origin: 'Three origins', notes: ['Balanced', 'Sweet', 'Smooth'], price: 499, img: 'product-house.jpg', pos: '70% 70%', alt: 'Roasted beans in a hand grinder' },
];

// Prices are in Indian rupees, formatted with Indian digit grouping (e.g. ₹1,398).
const rupees = (n) => `₹${n.toLocaleString('en-IN')}`;

export default function Products() {
  const [cart, setCart] = useState({});
  const [bump, setBump] = useState(0);
  const count = Object.values(cart).reduce((a, b) => a + b, 0);
  const total = products.reduce((sum, p) => sum + (cart[p.id] || 0) * p.price, 0);

  const add = (id) => {
    setCart((c) => ({ ...c, [id]: (c[id] || 0) + 1 }));
    setBump((b) => b + 1);
  };

  return (
    <section id="products" className="products section-pad">
      <div className="container">
        <div className="products__head">
          <div>
            <p className="eyebrow">Shop</p>
            <h2 className="section-title">Our freshest roasts</h2>
          </div>
          <div className="products__cart" aria-live="polite">
            <span key={bump} className="products__cart-count">{count}</span>
            <span>{count ? `${count} bag${count > 1 ? 's' : ''} · ${rupees(total)}` : 'Your bag is empty'}</span>
            {count > 0 && <button className="products__clear" onClick={() => setCart({})}>Clear</button>}
          </div>
        </div>
        <div className="products__grid">
          {products.map((p) => (
            <article key={p.id} className="products__card">
              <div className="products__art">
                <img src={`/images/${p.img}`} alt={p.alt} style={{ objectPosition: p.pos }} loading="lazy" />
                {p.badge && <span className="products__badge">{p.badge}</span>}
              </div>
              <div className="products__body">
                <h3>{p.name}</h3>
                <p className="products__origin">{p.origin} · 250 g</p>
                <ul className="products__notes">{p.notes.map((n) => <li key={n}>{n}</li>)}</ul>
                <div className="products__buy">
                  <strong>{rupees(p.price)}</strong>
                  <button className="btn btn--primary products__add" onClick={() => add(p.id)}>
                    {cart[p.id] ? `Added · ${cart[p.id]}` : 'Add to bag'}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
