import type {RatingQuery,RatingSummary} from '../../modules/ratings/domain/types';
export function RatingControls({query}:{query:RatingQuery}){
 return <><label className="text-sm font-bold">حداقل امتیاز<select name="minRating" defaultValue={query.minRating??''} className="field-input mt-2"><option value="">همهٔ امتیازها</option>{[1,2,3,4,5].map(value=><option key={value} value={value}>{new Intl.NumberFormat('fa-IR').format(value)} و بیشتر</option>)}</select></label><label className="text-sm font-bold">مرتب‌سازی<select name="sort" defaultValue={query.sort} className="field-input mt-2"><option value="default">ترتیب پیش‌فرض</option><option value="rating">بیشترین میانگین امتیاز</option><option value="rating-count">بیشترین تعداد ارزیابی</option></select></label></>;
}
export function RatingBadge({summary}:{summary:RatingSummary|null}){
 const number=new Intl.NumberFormat('fa-IR',{maximumFractionDigits:1});
 return <p className="mt-4 text-sm font-bold">{!summary?'امتیاز موقتاً در دسترس نیست':summary.average===null?'هنوز ارزیابی نشده':`${number.format(summary.average)} از ۵ · ${number.format(summary.count)} ارزیابی`}</p>;
}
