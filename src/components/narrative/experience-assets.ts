import {existsSync} from 'node:fs';
import {join} from 'node:path';
import {experiencePhotoSlots,type ExperienceAssets} from './experience-photos';
export function readExperienceAssets():ExperienceAssets{
 return Object.fromEntries(experiencePhotoSlots.flatMap(slot=>{
  const path=`/images/experiences/${slot}.webp`;
  return existsSync(join(process.cwd(),'public',path))?[[slot,path]]:[];
 }));
}
