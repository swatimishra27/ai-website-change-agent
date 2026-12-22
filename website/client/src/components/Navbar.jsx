import { useEffect, useState } from 'react';
import { sections } from '../sections/index.js';
import { goTo, pathFor } from './scroll.js';
import useScrollSpy from './useScrollSpy.js';
import './Navbar.css';

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const links = sections.filter((s) => s.label);
  const active = useScrollSpy(sections.map((s) => s.id));

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <header className={`navbar ${scrolled || open ? 'navbar--solid' : ''}`}>
      <a className="navbar__brand" href="/" onClick={goTo('hero', () => setOpen(false))}>
        <span className="navbar__logo">E&amp;O</span>
        <span>Ember &amp; Oak</span>
      </a>
      <button
        className={`navbar__toggle ${open ? 'is-open' : ''}`}
        aria-label="Toggle menu"
        aria-expanded={open}
        aria-controls="primary-nav"
        onClick={() => setOpen(!open)}
      >
        <span /><span /><span />
      </button>
      <nav id="primary-nav" className={`navbar__links ${open ? 'is-open' : ''}`} aria-label="Primary">
        {links.map((s) => (
          <a
            key={s.id}
            href={pathFor(s.id)}
            className={active === s.id ? 'is-active' : ''}
            aria-current={active === s.id ? 'true' : undefined}
            onClick={goTo(s.id, () => setOpen(false))}
          >
            {s.label}
          </a>
        ))}
      </nav>
    </header>
  );
}
