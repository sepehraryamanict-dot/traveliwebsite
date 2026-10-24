import {expect,test} from 'vitest';
import {profileInput,evaluationInput,mediaInput,claimInput,scoreEvaluation,assertEli,adjustedRating} from './editorial';
const profile={categoryId:'travel-tents',title:'معیار چادر',coverageThreshold:80,criteria:[
 {id:'quality',label:'کیفیت',weight:60,active:true,mandatory:true,critical:true},
 {id:'durability',label:'دوام',weight:20,active:true,mandatory:false,critical:false},
 {id:'carry',label:'حمل',weight:20,active:true,mandatory:false,critical:false},
]};
const scores=[{criterionId:'quality',score:4,notApplicable:false,criticalResult:'PASS' as const},{criterionId:'durability',score:5,notApplicable:false},{criterionId:'carry',score:null,notApplicable:false}];
test('published criteria have exactly100 active weight, unique stable IDs and strict input',()=>{
 expect(profileInput.parse(profile).coverageThreshold).toBe(80);
 for(const weight of [19,21])expect(()=>profileInput.parse({...profile,criteria:profile.criteria.map((c,i)=>i===2?{...c,weight}:c)})).toThrow();
 expect(()=>profileInput.parse({...profile,criteria:[profile.criteria[0],{...profile.criteria[1],id:'quality',weight:40}]})).toThrow();
 expect(()=>profileInput.parse({...profile,approvedById:'forged'})).toThrow();
});
test('weighted score uses coverage, mandatory, half-points and N/A instead of treating missing as zero',()=>{
 expect(scoreEvaluation(profile,scores)).toMatchObject({overall:4.25,coverage:80,publishable:true,badgeEligible:true});
 const almost={...profile,criteria:profile.criteria.map((c,i)=>({...c,weight:[59,20,21][i]}))};
 expect(scoreEvaluation(almost,scores)).toMatchObject({coverage:79,publishable:false,badgeEligible:false});
 expect(scoreEvaluation(profile,scores.map((s,i)=>i===2?{...s,notApplicable:true}:s))).toMatchObject({overall:4.25,coverage:100,publishable:true});
 expect(scoreEvaluation(profile,scores.map((s,i)=>i===0?{...s,score:null}:s))).toMatchObject({publishable:false,badgeEligible:false});
 expect(()=>scoreEvaluation(profile,scores.map((s,i)=>i===0?{...s,score:null,notApplicable:true}:s))).toThrow();
 expect(scoreEvaluation(profile,scores.map((s,i)=>i===0?{...s,criticalResult:'FAIL' as const}:s))).toMatchObject({publishable:true,badgeEligible:false});
});
test('invalid and unknown criteria or scores are rejected, including future client summary fields',()=>{
 const base={profileRevisionId:'profile-version',targetUse:'سفر',summary:'تجربه واقعی',reviewedDate:'2026-10-24',scores,privateEvidence:'reference'};
 for(const score of [0,5.5,4.25])expect(()=>evaluationInput.parse({...base,scores:[{...scores[0],score}]})).toThrow();
 expect(evaluationInput.parse({...base,scores:[{...scores[0],score:4.5}]}).scores[0].score).toBe(4.5);
 expect(()=>scoreEvaluation(profile,[...scores,{criterionId:'unknown',score:5,notApplicable:false}])).toThrow();
 expect(()=>evaluationInput.parse({...base,overall:5})).toThrow();
});
test('Eli signing is an exact configured active-session identity, not an administrator fallback',()=>{
 expect(()=>assertEli('admin',undefined)).toThrow('ELI_APPROVAL_REQUIRED');
 expect(()=>assertEli('super-admin','eli')).toThrow('ELI_APPROVAL_REQUIRED');
 expect(()=>assertEli('eli','eli')).not.toThrow();
});
test('review links reject unsafe URLs and claims require explicit evidence and coherent dates',()=>{
 const media={stage:'INITIAL',platform:'YOUTUBE',url:'https://www.youtube.com/watch?v=example',title:'بررسی',summary:'متن',publishedDate:'2026-10-24',sortOrder:0};
 expect(mediaInput.parse(media).stage).toBe('INITIAL');
 for(const url of ['javascript:alert(1)','https://user:password@example.com/video'])expect(()=>mediaInput.parse({...media,url})).toThrow();
 const claim={type:'ELI_CHOICE',scope:'کمپینگ',explanation:'برای کاربرد مشخص',privateEvidence:'private-reference',evaluationRevisionId:'evaluation-v1',issuedDate:'2026-10-24',reviewDate:'2027-01-01',expiryDate:'2027-06-01'};
 expect(claimInput.parse(claim).type).toBe('ELI_CHOICE');
 expect(()=>claimInput.parse({...claim,privateEvidence:''})).toThrow();
 expect(()=>claimInput.parse({...claim,expiryDate:'2026-01-01'})).toThrow();
});
test('adjusted rating has no invented prior and never displays an unrated product as rated',()=>{
 expect(adjustedRating(0,null,4,10)).toBeNull();
 expect(adjustedRating(10,5,3,10)).toBe(4);
 expect(()=>adjustedRating(10,5,3,0)).toThrow();
});
