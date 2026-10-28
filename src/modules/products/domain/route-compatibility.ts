export function assertCollectionRouteAvailable(rows:{id:string;slug:string;publishedSlug:string|null}[]):void {
 if(rows.some(row=>row.slug==='collections'||row.publishedSlug==='collections'))throw new Error('COLLECTION_ROUTE_COLLISION');
}
