import './Services.css';

const offerings = [
  { img: '/images/coffee-origin.jpg', pos: '50% 50%', alt: 'Roasted coffee beans spilling from a burlap sack', icon: '☕', title: 'Single-Origin Beans', text: 'Seasonal lots from Ethiopia, Colombia and Guatemala, roasted to order.' },
  { img: '/images/beans.jpg', pos: '85% 80%', alt: 'Close-up of freshly roasted coffee beans', icon: '📦', title: 'Coffee Subscription', text: 'Fresh beans every 1, 2 or 4 weeks. Pause or skip anytime.' },
  { img: '/images/coffee-brew.jpg', pos: '50% 45%', alt: 'Hot water being poured over coffee in a glass pour-over dripper', icon: '🎓', title: 'Brewing Workshops', text: 'Weekend classes on espresso, pour-over and latte art.' },
  { img: '/images/coffee-office.jpg', pos: '45% 40%', alt: 'A barista pouring a coffee from a tap in a modern office kitchen', icon: '🏢', title: 'Office Supply', text: 'Reliable wholesale coffee and equipment service for teams.' },
];

export default function Services() {
  return (
    <section id="services" className="services section-pad">
      <div className="container">
        <p className="eyebrow">What we do</p>
        <h2 className="section-title">Everything coffee, done properly</h2>
        <div className="services__grid">
          {offerings.map((o) => (
            <article key={o.title} className="services__card">
              <div className="services__media">
                <img src={o.img} alt={o.alt} loading="lazy" width="900" height="600" style={{ objectPosition: o.pos }} />
                <span className="services__icon" aria-hidden="true">{o.icon}</span>
              </div>
              <div className="services__body">
                <h3>{o.title}</h3>
                <p>{o.text}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
