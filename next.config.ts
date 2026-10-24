import type { NextConfig } from 'next';
const config: NextConfig = { poweredByHeader: false, ...(process.env.TRAVELI_BUILD_TARGET === 'staging' ? { distDir: '.local/staging/build' } : {}) };
export default config;
