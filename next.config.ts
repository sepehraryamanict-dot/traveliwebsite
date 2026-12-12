import type { NextConfig } from 'next';
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const target=process.env.TRAVELI_BUILD_TARGET;
const run=process.env.TRAVELI_E2E_RUN_ID;
if(target==='e2e'&&run&&!/^[a-z0-9-]{1,80}$/.test(run))throw new Error('INVALID_E2E_RUN_ID');
const distDir=target==='staging'?'.local/staging/build':target==='e2e'?(run?`.local/e2e/${run}/build`:'.local/e2e/build'):undefined;
const tsconfigPath=target==='e2e'&&run?`.local/e2e/${run}/tsconfig.json`:undefined;
if(tsconfigPath&&!existsSync(tsconfigPath)){
 mkdirSync(resolve(tsconfigPath,'..'),{recursive:true});
 // Next adds route type paths to this private copy, never to the tracked project config.
 writeFileSync(tsconfigPath,JSON.stringify({extends:'../../../tsconfig.json',include:[resolve('next-env.d.ts'),resolve('**/*.ts'),resolve('**/*.tsx')],exclude:[resolve('node_modules'),resolve('.local')]},null,2),{flag:'wx'});
}
const config: NextConfig = { poweredByHeader: false, experimental:{serverActions:{bodySizeLimit:'8mb'}}, ...(distDir?{distDir}:{}),...(tsconfigPath?{typescript:{tsconfigPath}}:{}) };
export default config;
