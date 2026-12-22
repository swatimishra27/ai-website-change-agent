import { useState } from 'react';
import { sections } from '../sections/index.js';
import { goTo, pathFor } from './scroll.js';
import './Footer.css';

const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;

// Simple stroke icons so the footer needs no icon library.
const icon = (children) => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
const SOCIALS = [
  { name: 'Instagram', href: 'https://www.instagram.com/', svg: icon(<><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.3" cy="6.7" r=".6" fill="currentColor" /></>) },
  { name: 'Facebook', href: 'https://www.facebook.com/', svg: icon(<path d="M14 8.5h2.5V5H14a3.5 3.5 0 0 0-3.5 3.5V11H8v3.5h2.5V21H14v-6.5h2.4l.6-3.5H14V9a.5.5 0 0 1 .5-.5z" />) },
  { name: 'X', href: 'https://x.com/', svg: icon(<><path d="M4 4l16 16" /><path d="M20 4L4 20" /></>) },
  { name: 'YouTube', href: 'https://www.youtube.com/', svg: icon(<><rect x="2.5" y="5.5" width="19" height="13" rx="4" /><path d="M10 9.5v5l4.5-2.5z" fill="currentColor" /></>) },
  { name: 'Pinterest', href: 'https://www.pinterest.com/', svg: icon(<><circle cx="12" cy="12" r="9" /><path d="M11 16.5l1.6-7M10.2 12.8c-.6-2.3 1.6-4 3.3-3 1.6 1 .9 4-1.2 4.4-.8.1-1.4-.4-1.6-.9" /></>) },
];
const TRUST = [
  { icon: '🚚', text: 'Free shipping over ₹999' },
  { icon: '🌍', text: 'Direct & fair trade' },
  { icon: '♻️', text: 'Compostable packaging' },
  { icon: '🔥', text: 'Roasted to order' },
];

function Newsletter() {
  const [email, setEmail] = useState('');
  const [trap, setTrap] = useState('');
  const [touched, setTouched] = useState(false);
  const [status, setStatus] = useState({ type: 'idle', text: '' });

  const error = !email.trim() ? 'Please enter your email.' : !EMAIL_RE.test(email.trim()) ? 'Please enter a valid email.' : '';
  const sending = status.type === 'loading';

  async function onSubmit(e) {
    e.preventDefault();
    setTouched(true);
    if (error) return;
    setStatus({ type: 'loading', text: 'Subscribing…' });
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), company: trap }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 429) throw new Error('Too many attempts. Please try again in a minute.');
      if (res.status === 400) throw new Error(data.errors?.email || 'Please check your email.');
      if (!res.ok) throw new Error(data.message || 'Something went wrong. Please try again.');
      setStatus({ type: 'success', text: data.message });
      setEmail('');
      setTouched(false);
    } catch (err) {
      setStatus({ type: 'error', text: err instanceof TypeError ? 'Cannot reach the server. Please try again.' : err.message });
    }
  }

  const shown = touched && error ? error : '';
  return (
    <form className="footer__news" onSubmit={onSubmit} noValidate>
      <label htmlFor="footer-email" className="footer__sr">Email address</label>
      <div className={`footer__news-row ${shown ? 'has-error' : ''}`}>
        <input
          id="footer-email" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com"
          value={email} disabled={sending} aria-invalid={shown ? 'true' : 'false'} aria-describedby="footer-news-msg"
          onChange={(e) => { setEmail(e.target.value); if (status.type !== 'idle') setStatus({ type: 'idle', text: '' }); }}
          onBlur={() => setTouched(true)}
        />
        <button className="btn btn--primary" disabled={sending}>{sending ? '…' : 'Join'}</button>
      </div>
      <input className="footer__trap" tabIndex={-1} autoComplete="off" aria-hidden="true" name="company" value={trap} onChange={(e) => setTrap(e.target.value)} />
      <p id="footer-news-msg" className={`footer__news-msg footer__news-msg--${shown ? 'error' : status.type}`} role={shown || status.type === 'error' ? 'alert' : 'status'}>
        {shown || status.text || 'Seasonal roasts, brewing tips and 10% off your first order.'}
      </p>
    </form>
  );
}

export default function Footer() {
  const links = sections.filter((s) => s.label);
  return (
    <footer className="footer">
      <div className="footer__trust">
        <ul className="footer__trust-list">
          {TRUST.map((t) => (<li key={t.text}><span aria-hidden="true">{t.icon}</span>{t.text}</li>))}
        </ul>
      </div>

      <div className="footer__main">
        <div className="footer__col footer__col--brand">
          <a className="footer__logo" href="/" onClick={goTo('hero')}><span>E&amp;O</span> Ember &amp; Oak</a>
          <p>Small-batch coffee, roasted slowly in Portland and delivered at its flavour peak.</p>
          <ul className="footer__social" aria-label="Social media">
            {SOCIALS.map((s) => (
              <li key={s.name}><a href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.name} title={s.name}>{s.svg}</a></li>
            ))}
          </ul>
        </div>

        <nav className="footer__col" aria-label="Footer">
          <h3>Explore</h3>
          <ul>
            {links.map((s) => (<li key={s.id}><a href={pathFor(s.id)} onClick={goTo(s.id)}>{s.label}</a></li>))}
          </ul>
        </nav>

        <div className="footer__col">
          <h3>Visit</h3>
          <address>
            <p>214 Alder Street<br />Portland, OR 97205</p>
            <p>Mon–Sat · 7am – 5pm<br />Sun · 8am – 3pm</p>
            <p><a href="mailto:hello@emberandoak.example">hello@emberandoak.example</a><br /><a href="tel:+15035550142">(503) 555-0142</a></p>
          </address>
        </div>

        <div className="footer__col footer__col--news">
          <h3>The Roast Report</h3>
          <Newsletter />
        </div>
      </div>

      <div className="footer__bottom">
        <span>© {new Date().getFullYear()} Ember &amp; Oak Coffee Roasters. All rights reserved.</span>
        <span className="footer__credit">Photos by Yasin Onus, Indra Projects, Ichsan Chairul, Sergey Kotenev, Faris Ristiansyah, Chase Chappell, Goran Ivos, Brandi Alexandra, Arwen &amp; Ashkan Forouzani on <a href="https://unsplash.com/" target="_blank" rel="noopener noreferrer">Unsplash</a></span>
        <span className="footer__legal"><span>Privacy</span><span>Terms</span><span>Shipping &amp; Returns</span></span>
        <a className="footer__top" href="/" onClick={goTo('hero')} aria-label="Back to top">Back to top <i aria-hidden="true">↑</i></a>
      </div>
    </footer>
  );
}
