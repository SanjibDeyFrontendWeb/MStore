import 'dotenv/config';

const required = ['MONGODB_URI', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'];

export function assertEnv() {
  const missing = required.filter((k) => !process.env[k]);
  if (missing.length) {
    console.error(`✖ Missing environment variables: ${missing.join(', ')}. See .env.example`);
    process.exit(1);
  }
}

export const env = {
  get nodeEnv() { return process.env.NODE_ENV || 'development'; },
  get port() { return Number(process.env.PORT) || 5000; },
  get mongoUri() { return process.env.MONGODB_URI; },
  get accessSecret() { return process.env.JWT_ACCESS_SECRET; },
  get refreshSecret() { return process.env.JWT_REFRESH_SECRET; },
  get accessExpires() { return process.env.JWT_ACCESS_EXPIRES || '15m'; },
  get refreshExpires() { return process.env.JWT_REFRESH_EXPIRES || '7d'; },
  get clientUrls() {
    return (process.env.CLIENT_URL || 'http://localhost:3000')
      .split(',')
      .map((s) => s.trim().replace(/\/$/, ''))
      .filter(Boolean);
  },
};
