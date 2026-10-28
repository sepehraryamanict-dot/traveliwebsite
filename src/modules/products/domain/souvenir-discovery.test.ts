import {expect,test} from 'vitest';
import {parseSouvenirDiscovery,validateDiscoveryForPublication} from './souvenir-discovery';
const base={local:false,craft:false,homemade:false,organicStatus:'NOT_CLAIMED'};
test('permits incomplete drafts but does not publish geographic or organic claims without evidence',()=>{
 expect(parseSouvenirDiscovery({...base,local:true})).toMatchObject({local:true});
 expect(()=>validateDiscoveryForPublication(parseSouvenirDiscovery({...base,local:true}))).toThrow('MISSING_ORIGIN');
 expect(()=>parseSouvenirDiscovery({...base,cityId:'city'})).toThrow();
 expect(()=>parseSouvenirDiscovery({...base,provinceName:'invented'})).toThrow();
 expect(()=>parseSouvenirDiscovery({...base,organicStatus:'VERIFIED'})).toThrow();
 expect(()=>validateDiscoveryForPublication(parseSouvenirDiscovery({...base,homemade:true,organicStatus:'CLAIMED'}))).not.toThrow();
});
