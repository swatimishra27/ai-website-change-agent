import * as Subscriber from '../models/subscriber.model.js';

export function subscribe(req, res) {
  if (typeof req.body?.company === 'string' && req.body.company.trim()) {
    return res.status(201).json({ ok: true, message: "You're on the list!" }); // honeypot
  }
  const { errors, value } = Subscriber.validate(req.body);
  if (Object.keys(errors).length) return res.status(400).json({ ok: false, errors });
  const { created } = Subscriber.subscribe(value.email);
  res.status(created ? 201 : 200).json({
    ok: true,
    message: created ? "You're on the list! Look out for our next roast." : "You're already subscribed — thank you!",
  });
}
