import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'./tests/e2e',testMatch:['equipment-day-night.spec.ts','equipment-product-pages.spec.ts'],timeout:120000,expect:{timeout:20000},workers:1,use:{baseURL:'http://127.0.0.1:3000',browserName:'chromium',channel:'msedge'},outputDir:'.local/equipment-qa/results'});
