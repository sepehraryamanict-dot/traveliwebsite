import type {RatingQuery,RatingSummaries,RatingSummary} from './types';
export function selectRatedProducts<T extends {id:string}>(products:T[],summaries:RatingSummaries,query:RatingQuery){
 if(query.invalid)return {products:[] as T[],invalid:true,unavailable:false};
 if(summaries.status==='unavailable')return {products,invalid:false,unavailable:true};
 const unrated:RatingSummary={count:0,sum:'0',average:null};const value=(id:string)=>summaries.byProductId[id]??unrated;
 const selected=products.filter(product=>{const score=value(product.id);return !query.minRating||(score.count>0&&BigInt(score.sum)>=BigInt(query.minRating)*BigInt(score.count));});
 if(query.sort!=='default')selected.sort((a,b)=>{
  const left=value(a.id),right=value(b.id);let comparison=0;
  if(query.sort==='rating-count')comparison=right.count-left.count;
  else if(!left.count||!right.count)comparison=right.count-left.count;
  else{const delta=BigInt(right.sum)*BigInt(left.count)-BigInt(left.sum)*BigInt(right.count);comparison=delta>0n?1:delta<0n?-1:0;}
  return comparison||right.count-left.count||(a.id<b.id?-1:a.id>b.id?1:0);
 });
 return {products:selected,invalid:false,unavailable:false};
}
