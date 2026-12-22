// View: shapes the JSON the client receives.
export const contactCreated = (record) => ({
  ok: true,
  message: `Thanks ${record.name.split(' ')[0]}, we'll be in touch soon!`,
});

export const validationFailed = (errors) => ({ ok: false, errors });

export const health = () => ({ status: 'ok', service: 'ember-oak-api' });
