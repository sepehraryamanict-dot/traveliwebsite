import {existsSync} from 'node:fs';
import {join} from 'node:path';
import {libraryPhotoSlots,type LibraryEditorialImages} from './library-editorial';
export function readLibraryEditorialImages():LibraryEditorialImages{
 return Object.fromEntries(libraryPhotoSlots.flatMap(slot=>{
  const path=`/images/journeys/${slot}.webp`;
  return existsSync(join(process.cwd(),'public',path))?[[slot,path]]:[];
 }));
}
