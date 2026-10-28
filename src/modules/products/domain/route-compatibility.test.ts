import {expect,test} from 'vitest';
import {assertCollectionRouteAvailable} from './route-compatibility';
test('blocks both published and draft product collisions without renaming anything',()=>{
 expect(()=>assertCollectionRouteAvailable([{id:'a',slug:'collections',publishedSlug:null}])).toThrow('COLLECTION_ROUTE_COLLISION');
 expect(()=>assertCollectionRouteAvailable([{id:'a',slug:'new-name',publishedSlug:'collections'}])).toThrow('COLLECTION_ROUTE_COLLISION');
 expect(()=>assertCollectionRouteAvailable([{id:'a',slug:'ring',publishedSlug:'old-ring'}])).not.toThrow();
});
