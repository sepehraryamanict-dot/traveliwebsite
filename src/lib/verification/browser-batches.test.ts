import {expect,test} from 'vitest';import {mkdtempSync,mkdirSync,writeFileSync} from 'node:fs';import {join} from 'node:path';import {tmpdir} from 'node:os';
import {discoverBrowserSpecs,partitionBrowserSpecs} from '../../../scripts/browser-batches.mjs';
test('verification batches keep every discovered spec once including nested files without unsafe paths',()=>{
 const directory=mkdtempSync(join(tmpdir(),'traveli-browser-specs-'));mkdirSync(join(directory,'nested'));writeFileSync(join(directory,'x.spec.ts'),'');writeFileSync(join(directory,'helper.ts'),'');writeFileSync(join(directory,'nested','y.spec.ts'),'');
 expect(discoverBrowserSpecs(directory)).toEqual(['nested/y.spec.ts','x.spec.ts']);const files=['e.spec.ts','d.spec.ts','c.spec.ts','b.spec.ts','a.spec.ts'];const groups=partitionBrowserSpecs(files,2);expect(groups.map(group=>group.length)).toEqual([2,2,1]);expect(groups.flat()).toEqual([...files].sort());
});
test('verification cannot silently accept no tests duplicate files or invalid batches',()=>{
 for(const files of [[],['x.spec.ts','x.spec.ts'],['../outside.spec.ts'],['helper.ts']])expect(()=>partitionBrowserSpecs(files)).toThrow();expect(()=>partitionBrowserSpecs(['x.spec.ts'],0)).toThrow();
});
