// In-page navigation without hash routing.
// Clicking a link smooth-scrolls to the section and sets a clean URL (/about). Opening or refreshing
// that URL scrolls to the same section (the server falls back to index.html for any path).

export const pathFor = (id) => (id === 'hero' ? '/' : `/${id}`);
export const idFromPath = (path = window.location.pathname) => path.replace(/^\/+|\/+$/g, '') || 'hero';

export function scrollToSection(id) {
  const el = document.getElementById(id);
  if (!el) return false;
  el.scrollIntoView({ behavior: 'auto', block: 'start' });
  return true;
}

// onClick handler for links: <a href="/contact" onClick={goTo('contact')}>
export const goTo = (id, after) => (e) => {
  e.preventDefault();
  if (scrollToSection(id) && window.location.pathname !== pathFor(id)) {
    window.history.pushState({ id }, '', pathFor(id));
  }
  after?.();
};
