import * as Message from '../models/message.model.js';
import * as view from '../views/contact.view.js';

export function createMessage(req, res) {
  // Bots that fill the hidden field get a fake success and nothing is stored.
  if (Message.isSpam(req.body)) return res.status(201).json(view.contactCreated({ name: 'friend' }));

  const { errors, value } = Message.validate(req.body);
  if (Object.keys(errors).length) return res.status(400).json(view.validationFailed(errors));
  res.status(201).json(view.contactCreated(Message.create(value)));
}
