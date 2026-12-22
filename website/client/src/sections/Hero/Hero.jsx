import { goTo } from '../../components/scroll.js';
import './Hero.css';

export default function Hero() {
  return (
    <section id="hero" className="hero">
      <div className="hero__inner container">
        <div className="hero__copy">
          <p className="hero__eyebrow">Small-batch roasters · Portland</p>
          <h1 className="hero__title">Coffee roasted slow, <em>served with soul.</em></h1>
          <p className="hero__subtitle">Single-origin beans, roasted in tiny batches every morning and at your door within 48 hours.</p>
          <div className="hero__actions">
            <a href="/services" onClick={goTo('services')} className="btn btn--primary">Explore our coffee</a>
            <a href="/contact" onClick={goTo('contact')} className="btn btn--ghost">Visit the roastery</a>
          </div>
        </div>
        <div className="hero__visual">
          <div className="hero__photo">
            <img src="/images/barista.jpg" alt="A barista holding a freshly poured latte with rosette art" width="1600" height="2400" fetchpriority="high" />
          </div>
          <span className="hero__chip hero__chip--top">🔥 Roasted this morning</span>
          <span className="hero__chip hero__chip--bottom">★ 4.9 · 1,200+ reviews</span>
        </div>
      </div>
    </section>
  );
}
