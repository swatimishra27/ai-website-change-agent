import './About.css';

const stats = [
  { value: '12', label: 'Partner farms' },
  { value: '48h', label: 'Roast to doorstep' },
  { value: '9 yrs', label: 'Roasting craft' },
];

export default function About() {
  return (
    <section id="about" className="about section-pad">
      <div className="container about__grid">
        <figure className="about__photo">
          <img src="/images/barista2.jpg" alt="A barista resting a hand on a freshly made latte" width="1600" height="2000" loading="lazy" />
          <figcaption>Since 2016</figcaption>
        </figure>
        <div className="about__content">
          <p className="eyebrow">Our story</p>
          <h2 className="section-title">From a garage roaster to your morning ritual</h2>
          <p className="about__text">
            We started in 2016 with a second-hand drum roaster and one idea: great coffee should be traceable,
            fairly paid for, and roasted close to the people who drink it. Today we buy directly from twelve
            farms and roast every order by hand in Portland.
          </p>
          <ul className="about__stats">
            {stats.map((s) => (
              <li key={s.label} className="about__stat">
                <strong>{s.value}</strong>
                <span>{s.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
