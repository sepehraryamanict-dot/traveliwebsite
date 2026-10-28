import type {Prisma} from '@prisma/client';
import {claimUnitAmounts} from '../../commerce/domain/returns';
import type {ProtectionPolicy} from '../domain/policy';
type Tx=Prisma.TransactionClient;
export async function unitEntitlements(tx:Tx,allocationId:string,policy:ProtectionPolicy,now:Date){
 const lines=await tx.$queryRaw<{id:string;quantity:number;amountMinor:bigint;partnerMinor:bigint;platformMinor:bigint;reserveMinor:bigint}[]>`SELECT id,quantity,"amountMinor","partnerMinor","platformMinor","reserveMinor" FROM "SellerAllocationLine" WHERE "allocationId"=${allocationId} ORDER BY id`;
 const shipments=await tx.$queryRaw<{lineId:string;ordinal:number;state:string;deliveredAt:Date|null}[]>`SELECT u."lineId",u.ordinal,f.state,f."deliveredAt" FROM "FulfillmentUnit" u JOIN "Fulfillment" f ON f.id=u."fulfillmentId" WHERE f."allocationId"=${allocationId} AND f.state<>'CANCELED'`;
 const excluded=await tx.$queryRaw<{lineId:string;ordinal:number}[]>`SELECT u."lineId",u.ordinal FROM "ProtectedCaseUnit" u JOIN "ProtectedCase" c ON c.id=u."caseId" WHERE u."allocationId"=${allocationId} AND c.state NOT IN ('REJECTED','WITHDRAWN','CLOSED_NO_REFUND') UNION SELECT x."lineId",x.ordinal FROM "ProtectedUnitCancellation" x JOIN "SellerAllocationLine" l ON l.id=x."lineId" WHERE l."allocationId"=${allocationId}`;
 const releases=await tx.$queryRaw<{lineId:string;ordinal:number;amount:bigint}[]>`SELECT u."lineId",u.ordinal,sum(u."amountMinor")::bigint AS amount FROM "SettlementReserveReleaseUnit" u JOIN "SellerAllocationLine" l ON l.id=u."lineId" WHERE l."allocationId"=${allocationId} GROUP BY u."lineId",u.ordinal`;
 const blocked=new Set(excluded.map(u=>`${u.lineId}:${u.ordinal}`));let normal=0n,early=0n,normalNewest:Date|null=null,riskMature=true,riskMatureMinor=0n,remainingUnits=0;
 const reserves:{lineId:string;ordinal:number;remaining:bigint}[]=[];
 for(const l of lines)for(const u of claimUnitAmounts({quantity:l.quantity,amountMinor:l.amountMinor.toString(),partnerMinor:l.partnerMinor.toString(),platformMinor:l.platformMinor.toString(),reserveMinor:l.reserveMinor.toString()})){
  if(blocked.has(`${l.id}:${u.ordinal}`))continue;remainingUnits++;
  const shipment=shipments.find(s=>s.lineId===l.id&&s.ordinal===u.ordinal),net=BigInt(u.partner)-BigInt(u.reserve),released=releases.find(r=>r.lineId===l.id&&r.ordinal===u.ordinal)?.amount??0n,delivered=shipment?.state==='DELIVERED'?shipment.deliveredAt:null;
  if(shipment&&['CARRIER_ACCEPTED','IN_TRANSIT','DELIVERED'].includes(shipment.state))early+=net+released;
  if(delivered&&+now-+delivered>=policy.objectionMs){normal+=net+released;if(!normalNewest||+delivered>+normalNewest)normalNewest=delivered;}
  if(!delivered||+now-+delivered<Math.max(policy.riskReleaseMs,policy.returnWindowMs,policy.objectionMs))riskMature=false;else riskMatureMinor+=net+released;
  if(delivered&&+now-+delivered>=Math.max(policy.reserveReleaseMs,policy.returnWindowMs,policy.objectionMs)&&BigInt(u.reserve)>released)reserves.push({lineId:l.id,ordinal:u.ordinal,remaining:BigInt(u.reserve)-released});
 }
 return {normal,early,normalNewest,reserves,riskMature,riskMatureMinor,remainingUnits};
}
