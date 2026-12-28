const required = [];
const warnings = [];

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  required.push('JWT_SECRET must be set when NODE_ENV=production.');
}

const port = process.env.PORT;
if (port !== undefined) {
  const parsed = Number(port);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    required.push('PORT must be an integer between 1 and 65535.');
  }
}

if (process.env.NODE_ENV !== 'production' && !process.env.JWT_SECRET) {
  warnings.push('JWT_SECRET is not set; the application will use its local development fallback.');
}

for (const warning of warnings) console.warn(`Warning: ${warning}`);
if (required.length) {
  for (const message of required) console.error(`Error: ${message}`);
  process.exitCode = 1;
} else {
  console.log('Environment configuration check passed.');
}
