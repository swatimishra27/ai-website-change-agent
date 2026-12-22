// Section registry: one line per section, in page order.
// `label` puts the section in the navbar. The AI agent edits this file only
// through the two AGENT markers below — do not remove them.
import Hero from './Hero/Hero.jsx';
import About from './About/About.jsx';
import Services from './Services/Services.jsx';
import Contact from './Contact/Contact.jsx';
import Faq from './Faq/Faq.jsx';
import Origins from './Origins/Origins.jsx';
import Process from './Process/Process.jsx';
import Products from './Products/Products.jsx';
import Testimonials from './Testimonials/Testimonials.jsx';
import Cta from './Cta/Cta.jsx';
// AGENT:IMPORTS

export const sections = [
  { id: 'hero', label: 'Home', Component: Hero },
  { id: 'origins', Component: Origins },
  { id: 'about', label: 'Our Story', Component: About },
  { id: 'services', label: 'Coffee', Component: Services },
  { id: 'products', label: 'Shop', Component: Products },
  { id: 'process', Component: Process },
  { id: 'testimonials', Component: Testimonials },
  { id: 'faq', label: 'FAQ', Component: Faq },
  { id: 'cta', Component: Cta },
  { id: 'contact', label: 'Visit', Component: Contact },
  // AGENT:SECTIONS
];
