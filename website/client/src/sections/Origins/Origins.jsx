import './Origins.css';

const origins = ['Ethiopia · Yirgacheffe', 'Colombia · Huila', 'Guatemala · Antigua', 'Kenya · Nyeri', 'Costa Rica · Tarrazú', 'Brazil · Cerrado'];

export default function Origins() {
  return (
    <section id="origins" className="origins" aria-label="Where our beans come from">
      <ul className="origins__list container">
        {origins.map((o) => (
          <li key={o} className="origins__item"><i aria-hidden="true">✦</i>{o}</li>
        ))}
      </ul>
    </section>
  );
}
