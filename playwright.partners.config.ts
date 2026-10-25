import base from './playwright.config';
import {defineConfig} from '@playwright/test';
export default defineConfig({...base,testMatch:'partners.spec.ts',globalSetup:'./tests/e2e/partners-prepare.ts',outputDir:'.local/partners-e2e-results'});
