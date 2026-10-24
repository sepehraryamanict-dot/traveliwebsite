import type {PrismaClient} from '@prisma/client';
import {db} from '../../../lib/db';
import {PublicReadCache,publicReadCache,type PublicReadSource} from '../../operations/public-read-cache';
import {readPublicReadVersion} from '../../operations/public-read-version';
import type {Storefront} from '../domain/types';
export async function readPublicTaxonomy(storefront:Storefront,client:PrismaClient=db,cache:PublicReadCache|null=client===db?publicReadCache:null){
 const load=()=>client.productCategory.findMany({where:{storefront},select:{id:true,storefront:true,slug:true,name:true,parentId:true,sortOrder:true},orderBy:[{sortOrder:'asc'},{name:'asc'}]});
 if(!cache)return load();const source:PublicReadSource=`taxonomy:fa:${storefront}`,version=await readPublicReadVersion(client,source);
 return version===null?load():cache.read(source,version,load);
}
