import * as view from '../views/contact.view.js';

export const getHealth = (_req, res) => res.json(view.health());
