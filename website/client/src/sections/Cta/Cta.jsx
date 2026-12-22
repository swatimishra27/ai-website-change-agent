import { goTo } from '../../components/scroll.js';
import './Cta.css';

export default function Cta() {
  return (
    <section id="cta" className="cta">
      <div className="cta__inner container">
        <span className="cta__bean cta__bean--1" aria-hidden="true" />
        <span className="cta__bean cta__bean--2" aria-hidden="true" />
        <span className="cta__bean cta__bean--3" aria-hidden="true" />
        <p className="cta__eyebrow">Join the roast club</p>
        <h2 className="cta__title">Your first bag ships free.</h2>
        <p className="cta__text">Subscribe to fresh coffee every 1, 2 or 4 weeks. Pause or cancel anytime.</p>
        <a href="/contact" onClick={goTo('contact')} className="btn btn--primary cta__btn">Get started</a>
      </div>
    </section>
  );
}
