import './Testimonials.css';

const reviews = [
  { name: 'Maya R.', role: 'Subscriber since 2021', text: 'The Yirgacheffe tastes like it was roasted this morning, because it practically was. I will not go back to supermarket beans.' },
  { name: 'Daniel K.', role: 'Café owner, Seattle', text: 'Consistent, fresh and the team actually answers the phone. Our espresso scores jumped within a week of switching.' },
  { name: 'Priya S.', role: 'Home barista', text: 'The workshop taught me more about pour-over in two hours than a year of YouTube. Also, the cookies are dangerous.' },
];

const initials = (n) => n.split(' ').map((p) => p[0]).join('');

export default function Testimonials() {
  return (
    <section id="testimonials" className="testimonials section-pad">
      <div className="container">
        <p className="eyebrow">Kind words</p>
        <h2 className="section-title">Loved by 1,200+ coffee drinkers</h2>
        <div className="testimonials__grid">
          {reviews.map((r) => (
            <figure key={r.name} className="testimonials__card">
              <div className="testimonials__stars" aria-label="5 out of 5 stars">★★★★★</div>
              <blockquote>“{r.text}”</blockquote>
              <figcaption>
                <span className="testimonials__avatar" aria-hidden="true">{initials(r.name)}</span>
                <span><strong>{r.name}</strong><small>{r.role}</small></span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
