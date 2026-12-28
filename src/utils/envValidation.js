function validateEnvironment(env = process.env) {
  const errors = [];
  const secret = typeof env.JWT_SECRET === 'string' ? env.JWT_SECRET : '';
  if (secret.length < 32) errors.push('JWT_SECRET must contain at least 32 characters.');
  const port = env.PORT === undefined || env.PORT === '' ? 3000 : Number(env.PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) errors.push('PORT must be an integer between 1 and 65535.');
  const nodeEnv = env.NODE_ENV || 'development';
  if (!['development', 'test', 'production'].includes(nodeEnv)) errors.push('NODE_ENV must be development, test or production.');
  return { valid: errors.length === 0, errors, config: errors.length ? null : { port, nodeEnv } };
}

module.exports = { validateEnvironment };