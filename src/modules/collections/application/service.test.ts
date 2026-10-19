import {expect,test} from 'vitest';
import {CollectionManagementService} from './service';
import type {CollectionRepository} from './repository';
test('rejects non-admin reads and writes before reaching persistence',async()=>{
 const repository=new Proxy({},{get(){throw new Error('REPOSITORY_MUST_NOT_BE_CALLED');}}) as CollectionRepository;
 const service=new CollectionManagementService(repository);const actor={id:'a',roles:['Member']};
 await expect(service.list(actor)).rejects.toThrow('FORBIDDEN');await expect(service.get(actor,'a')).rejects.toThrow('FORBIDDEN');
 await expect(service.create(actor,{})).rejects.toThrow('FORBIDDEN');await expect(service.edit(actor,'a',1,{})).rejects.toThrow('FORBIDDEN');
 await expect(service.move(actor,'a',1,'Published')).rejects.toThrow('FORBIDDEN');
});
test('rejects nonpositive versions before accessing the collection repository',async()=>{
 const repository=new Proxy({},{get(){throw new Error('REPOSITORY_MUST_NOT_BE_CALLED');}}) as CollectionRepository;
 const service=new CollectionManagementService(repository);const actor={id:'a',roles:['Admin']};
 await expect(service.edit(actor,'a',0,{})).rejects.toMatchObject({name:'ZodError'});
 await expect(service.move(actor,'a',-1,'Published')).rejects.toMatchObject({name:'ZodError'});
});
