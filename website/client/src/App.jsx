import { useEffect } from 'react';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import { idFromPath, scrollToSection } from './components/scroll.js';
import { sections } from './sections/index.js';

// The page is just the ordered list from sections/index.js, so the AI agent
// can add, reorder or edit sections without touching this file.
export default function App() {
  // Deep links (/contact), refresh, and browser back/forward all land on the right section.
  useEffect(() => {
    const go = () => {
      const id = idFromPath();
      if (id === 'hero') window.scrollTo(0, 0);
      else scrollToSection(id);
    };
    const first = requestAnimationFrame(() => go());
    const onPop = () => go();
    window.addEventListener('popstate', onPop);
    return () => {
      cancelAnimationFrame(first);
      window.removeEventListener('popstate', onPop);
    };
  }, []);

  return (
    <>
      <Navbar />
      <main>
        {sections.map(({ id, Component }) => (
          <Component key={id} />
        ))}
      </main>
      <Footer />
    </>
  );
}
