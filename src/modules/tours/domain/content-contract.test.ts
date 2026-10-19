import {expect,test} from 'vitest';
import {contentInput} from '../../content/application/service';
test('new generic CMS tour creation requires structured draft',()=>{expect(contentInput.safeParse({title:'Tour',body:'Text',slug:'new-tour',kind:'tours',locale:'fa'}).success).toBe(false);});
