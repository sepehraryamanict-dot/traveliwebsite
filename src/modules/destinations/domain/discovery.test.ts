import {expect,test} from 'vitest';
import {parseDestinationQuery,normalizePlaceSearch} from './discovery';
const now=new Date('2026-03-31T21:00:00Z');
test('discovery validates GET values and Tehran current month, never broadens malformed filters',()=>{
 expect(parseDestinationQuery({season:'now',view:'map'},now)).toMatchObject({invalid:false,month:4,view:'map',page:1});
 for(const input of [{country:['ir','tr']},{category:'unknown'},{page:'1.2'},{page:'10001'},{q:'x'.repeat(201)},{west:'20'},{west:'20',east:'30',south:'40',north:'10',area:'1'},{view:'broken'}])expect(parseDestinationQuery(input,now).invalid).toBe(true);
 expect(parseDestinationQuery({area:'1',west:'170',east:'-170',south:'-20',north:'20'},now)).toMatchObject({invalid:false,bounds:{west:170,east:-170,south:-20,north:20}});
});
test('search normalizes spelling but not identity',()=>{expect(normalizePlaceSearch('  كيش‌ ي  ')).toBe('کیش ی');});
