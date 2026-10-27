import Link from 'next/link';
import {partnerUser} from '../../modules/partners/application/page-access';
import {ProtectedCommerceUI} from '../../modules/settlements/infrastructure/ui';
import {FinanceAuthority} from '../../modules/settlements/infrastructure/finance-authority';
import {db} from '../../lib/db';
export async function ProtectedAccountLinks(){
 const user=await partnerUser(),options={eliUserId:process.env.ELI_APPROVER_USER_ID};
 if(!await new ProtectedCommerceUI(db,options).ready())return null;
 const eli=user.id===options.eliUserId,operator=eli||user.roles.some(r=>['Admin','Super Admin'].includes(r.role));
 let finance=false;try{finance=await new FinanceAuthority(db,options).check(user.id);}catch(error){if(!(error instanceof Error)||error.message!=='FINANCE_AUTHORITY_REQUIRED')throw error;}
 if(!eli&&!operator&&!finance)return null;
 return <nav aria-label="اختیارهای حفاظت خرید" className="mx-auto flex max-w-6xl flex-wrap gap-6 px-6 py-4">{eli&&<Link href="/fa/admin/settlements">صف تسویه و اختیار مالی الی</Link>}{finance&&<Link href="/fa/admin/disputes">رسیدگی مالی به اختلاف‌ها</Link>}{operator&&<Link href="/fa/admin/fulfillment">بررسی شواهد ارسال</Link>}</nav>;
}
