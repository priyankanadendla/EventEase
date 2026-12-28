'use strict';
function loadConfig(env = process.env) {
  const rawPort = env.PORT === undefined || env.PORT === '' ? '4200' : env.PORT;
  const port = Number(rawPort);
  if (!Number.isSafeInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be an integer between 1 and 65535.');
  const nodeEnv = env.NODE_ENV || 'development';
  if (!['development', 'test', 'production'].includes(nodeEnv)) throw new Error('NODE_ENV must be development, test, or production.');
  if (nodeEnv === 'production' && (!env.JWT_SECRET || env.JWT_SECRET.length < 32)) {
    throw new Error('JWT_SECRET must contain at least 32 characters in production.');
  }
  return Object.freeze({ port, nodeEnv, jwtSecret: env.JWT_SECRET || 'local_development_secret_change_me' });
}
module.exports = { loadConfig };
