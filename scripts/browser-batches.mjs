import {readdirSync} from 'node:fs';
import {join} from 'node:path';
const specPattern=/\.(?:spec|test)\.[cm]?[jt]sx?$/;
export function discoverBrowserSpecs(directory){
 const files=[];function walk(relative){for(const entry of readdirSync(join(directory,relative),{withFileTypes:true})){const path=join(relative,entry.name);if(entry.isDirectory())walk(path);else if(entry.isFile()&&specPattern.test(entry.name))files.push(path.replaceAll('\\','/'));}}
 walk('');return files.sort();
}
export function partitionBrowserSpecs(files,size=4){
 if(!Number.isInteger(size)||size<1||!files.length)throw new Error('INVALID_BROWSER_BATCH');
 const ordered=files.map(file=>file.replaceAll('\\','/')).sort();if(new Set(ordered).size!==ordered.length||ordered.some(file=>!specPattern.test(file)||file.startsWith('/')||file.split('/').some(part=>!part||part==='..'||part==='.'||part.includes(':'))))throw new Error('INVALID_BROWSER_SPEC');
 const batches=[];for(let index=0;index<ordered.length;index+=size)batches.push(ordered.slice(index,index+size));return batches;
}
