import { useRef, useState } from 'react';
import './Contact.css';

// Keep these rules in sync with website/server/src/models/message.model.js
const LIMITS = { nameMin: 2, nameMax: 60, messageMin: 10, messageMax: 500 };
const NAME_RE = /^\p{L}[\p{L}\p{M}\s'.-]*$/u;
const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;

const validators = {
  name(v) {
    const s = v.trim();
    if (!s) return 'Please enter your name.';
    if (s.length < LIMITS.nameMin) return `Name must be at least ${LIMITS.nameMin} characters.`;
    if (s.length > LIMITS.nameMax) return `Name must be ${LIMITS.nameMax} characters or fewer.`;
    if (!NAME_RE.test(s)) return 'Use letters only (spaces, apostrophes, dots and hyphens are fine).';
    return '';
  },
  email(v) {
    const s = v.trim();
    if (!s) return 'Please enter your email.';
    if (s.length > 254 || !EMAIL_RE.test(s)) return 'Please enter a valid email, like name@example.com.';
    return '';
  },
  message(v) {
    const s = v.trim();
    if (!s) return 'Please write a message.';
    if (s.length < LIMITS.messageMin) return `Message must be at least ${LIMITS.messageMin} characters (${s.length} so far).`;
    if (s.length > LIMITS.messageMax) return `Message must be ${LIMITS.messageMax} characters or fewer.`;
    return '';
  },
};
const FIELDS = Object.keys(validators);
const EMPTY = { name: '', email: '', message: '', company: '' }; // `company` is a hidden spam trap

export default function Contact() {
  const [values, setValues] = useState(EMPTY);
  const [touched, setTouched] = useState({});
  const [serverErrors, setServerErrors] = useState({});
  const [status, setStatus] = useState({ type: 'idle', text: '' });
  const refs = { name: useRef(), email: useRef(), message: useRef() };

  const errors = Object.fromEntries(FIELDS.map((f) => [f, validators[f](values[f])]));
  const shown = (f) => (touched[f] ? errors[f] : '') || serverErrors[f] || '';
  const sending = status.type === 'loading';

  const onChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    if (serverErrors[name]) setServerErrors(({ [name]: _drop, ...rest }) => rest);
    if (status.type === 'success' || status.type === 'error') setStatus({ type: 'idle', text: '' });
  };
  const onBlur = (e) => setTouched((t) => ({ ...t, [e.target.name]: true }));

  async function onSubmit(e) {
    e.preventDefault();
    setTouched({ name: true, email: true, message: true });
    const firstBad = FIELDS.find((f) => errors[f]);
    if (firstBad) {
      refs[firstBad].current?.focus();
      setStatus({ type: 'error', text: 'Please fix the highlighted fields.' });
      return;
    }
    setStatus({ type: 'loading', text: 'Sending…' });
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.trim()]))),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 400 && data.errors) {
        setServerErrors(data.errors);
        refs[FIELDS.find((f) => data.errors[f])]?.current?.focus();
        throw new Error('Please fix the highlighted fields.');
      }
      if (res.status === 429) throw new Error('Too many messages. Please wait a minute and try again.');
      if (!res.ok) throw new Error(data.message || 'Something went wrong on our side. Please try again.');
      setStatus({ type: 'success', text: data.message });
      setValues(EMPTY);
      setTouched({});
      setServerErrors({});
    } catch (err) {
      const offline = err instanceof TypeError;
      setStatus({ type: 'error', text: offline ? 'Cannot reach the server. Check your connection and try again.' : err.message });
    }
  }

  const field = (name, label, props = {}, Tag = 'input') => {
    const error = shown(name);
    return (
      <div className={`contact__field ${error ? 'has-error' : ''}`}>
        <label htmlFor={`contact-${name}`}>{label}</label>
        <Tag
          id={`contact-${name}`}
          name={name}
          ref={refs[name]}
          value={values[name]}
          onChange={onChange}
          onBlur={onBlur}
          disabled={sending}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={error ? `contact-${name}-error` : undefined}
          {...props}
        />
        {error && <p className="contact__error" id={`contact-${name}-error`} role="alert">{error}</p>}
      </div>
    );
  };

  const left = LIMITS.messageMax - values.message.length;

  return (
    <section id="contact" className="contact section-pad">
      <div className="container contact__grid">
        <div>
          <p className="eyebrow">Visit us</p>
          <h2 className="section-title">Come say hello</h2>
          <p className="contact__text">Pull up a stool at the roastery bar, or send us a note.</p>
          <ul className="contact__info">
            <li><span aria-hidden="true">📍</span> 214 Alder Street, Portland, OR</li>
            <li><span aria-hidden="true">🕖</span> Mon–Sat 7am–5pm · Sun 8am–3pm</li>
            <li><span aria-hidden="true">✉️</span> hello@emberandoak.example</li>
          </ul>
        </div>

        <form className="contact__form" onSubmit={onSubmit} noValidate>
          <div className="contact__row">
            {field('name', 'Name', { type: 'text', autoComplete: 'name', maxLength: 80, placeholder: 'Jane Doe' })}
            {field('email', 'Email', { type: 'email', autoComplete: 'email', inputMode: 'email', placeholder: 'jane@example.com' })}
          </div>
          {field('message', 'Message', { rows: 4, placeholder: 'How can we help?' }, 'textarea')}
          <p className={`contact__count ${left < 0 ? 'is-over' : ''}`} aria-live="off">
            {left >= 0 ? `${left} characters left` : `${-left} over the limit`}
          </p>

          {/* Honeypot: hidden from people, bots fill it in */}
          <div className="contact__trap" aria-hidden="true">
            <label>Company<input name="company" tabIndex={-1} autoComplete="off" value={values.company} onChange={onChange} /></label>
          </div>

          <button className="btn btn--primary contact__submit" disabled={sending}>{sending ? 'Sending…' : 'Send message'}</button>
          <p className={`contact__status contact__status--${status.type}`} role={status.type === 'error' ? 'alert' : 'status'}>{status.text}</p>
        </form>
      </div>
    </section>
  );
}
