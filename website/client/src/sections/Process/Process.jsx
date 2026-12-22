import './Process.css';

const steps = [
  { icon: '🌱', title: 'Source', text: 'We visit farms and pay well above fair-trade prices for the best lots.' },
  { icon: '🔥', title: 'Roast', text: 'Small 12 kg batches, roasted by hand and profiled for each origin.' },
  { icon: '📦', title: 'Pack', text: 'Sealed within hours in one-way valve bags to lock in the aroma.' },
  { icon: '🏠', title: 'Brew', text: 'At your door in 48 hours, at its flavour peak. Brew it your way.' },
];

export default function Process() {
  return (
    <section id="process" className="process section-pad">
      <div className="container">
        <p className="eyebrow">How it works</p>
        <h2 className="section-title">From farm to cup in four steps</h2>
        <ol className="process__steps">
          {steps.map((s, i) => (
            <li key={s.title} className="process__step">
              <span className="process__num">{i + 1}</span>
              <span className="process__icon" aria-hidden="true">{s.icon}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
