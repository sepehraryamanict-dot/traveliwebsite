import {defineConfig} from '@playwright/test';
import {appOrigin} from './tests/e2e/origin';
export default defineConfig({testDir:'./tests/e2e',testMatch:'protected-commerce.spec.ts',globalSetup:'./tests/e2e/protected-prepare.ts',timeout:180000,expect:{timeout:20000},workers:1,use:{baseURL:appOrigin,browserName:'chromium',channel:process.platform==='win32'?'msedge':undefined},webServer:{command:`npm run dev -- --hostname 127.0.0.1 --port ${new URL(appOrigin).port}`,url:`${appOrigin}/api/health`,reuseExistingServer:false,timeout:120000}});
