import { useState } from 'react';
import './Faq.css';

const faqs = [
  {
    q: 'How often are the subscriptions shipped?',
    a: 'We roast and ship every week to ensure maximum freshness. You can choose to receive your deliveries every 1, 2, or 4 weeks depending on how much coffee you drink.'
  },
  {
    q: 'Can I pause, skip, or cancel my subscription?',
    a: 'Absolutely! You have full control over your subscription via your account portal. You can easily skip a delivery, pause for a vacation, or cancel at any time with zero hassle.'
  },
  {
    q: 'Can I choose whole bean or ground coffee?',
    a: 'Yes, all our coffees are available as whole bean for ultimate freshness or custom-ground to suit your preferred brewing method (drip, French press, espresso, pour-over, and more).'
  },
  {
    q: 'How do you select the coffees for my box?',
    a: 'Our roasters curate a rotating selection of seasonal single-origin beans and signature blends. If you choose our curated subscription, you will experience a new flavor profile with every delivery.'
  }
];

export default function Faq() {
  const [openIndex, setOpenIndex] = useState(0);

  const toggleFaq = (index) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section id="faq" className="faq section-pad">
      <div className="container">
        <p className="eyebrow">Got questions?</p>
        <h2 className="section-title">Frequently asked questions</h2>
        <div className="faq__list">
          {faqs.map((item, index) => {
            const isOpen = openIndex === index;
            return (
              <div 
                key={item.q} 
                className={`faq__item ${isOpen ? 'faq__item--open' : ''}`}
              >
                <button 
                  className="faq__question"
                  onClick={() => toggleFaq(index)}
                  aria-expanded={isOpen}
                >
                  <span>{item.q}</span>
                  <span className="faq__icon" aria-hidden="true">{isOpen ? '−' : '+'}</span>
                </button>
                {isOpen && (
                  <div className="faq__answer">
                    <p>{item.a}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
