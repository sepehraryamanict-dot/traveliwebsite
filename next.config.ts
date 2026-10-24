import type { NextConfig } from 'next';
const target=process.env.TRAVELI_BUILD_TARGET;
const distDir=target==='staging'?'.local/staging/build':target==='e2e'?'.local/e2e/build':undefined;
const config: NextConfig = { poweredByHeader: false, ...(distDir?{distDir}:{}) };
export default config;
