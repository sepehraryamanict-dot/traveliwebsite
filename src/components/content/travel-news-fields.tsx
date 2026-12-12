import { newsCategories, parseTravelNews } from '../../modules/content/domain/travel-news';

export function TravelNewsFields({ body = '', values, errors }: { body?: string; values?: Record<string,string>; errors?: Record<string, string[] | undefined> }) {
  const item = parseTravelNews(body);
  const value = (key: keyof typeof item) => values?.[key] ?? item[key];
  const controls = [
    ['summary', 'خلاصه', 400], ['destination', 'شهر یا مقصد', 240],
    ['source', 'نام منبع', 240], ['sourceUrl', 'نشانی منبع', 1500],
    ['image', 'نشانی تصویر', 1500], ['alt', 'توضیح تصویر', 240],
    ['relatedTitle', 'عنوان راهنما، روایت یا تجربه مرتبط', 240], ['relatedPath', 'مسیر محتوای مرتبط در تراولی (مانند /fa/destinations/kashan)', 300],
    ['credit', 'اعتبار عکس', 240], ['impact', 'برای سفر شما چه تغییری می‌کند؟', 600],
  ] as const;
  return <fieldset className="grid gap-4 rounded-xl border border-line p-4">
    <legend className="px-2 font-bold">مشخصات خبر سفر</legend>
    <label>دسته‌بندی<select name="category" defaultValue={value('category')} className="field-input mt-2">
      <option value="">انتخاب دسته</option>
      {newsCategories.map(category => <option key={category}>{category}</option>)}
    </select></label>
    <label>جایگاه<select name="placement" defaultValue={value('placement')} className="field-input mt-2">
      <option value="standard">تازه‌ترین خبرها</option><option value="lead">خبر شاخص</option><option value="selected">خبر منتخب</option>
    </select></label>
    {controls.map(([name, label, maxLength]) => {
      const url = name === 'sourceUrl' || name === 'image';
      const message = errors?.[name]?.join(' ');
      return <label key={name}>{label}<input name={name} type={url ? 'url' : 'text'} dir={url || name === 'relatedPath' ? 'ltr' : undefined} maxLength={maxLength} aria-invalid={Boolean(message)} defaultValue={value(name)} className="field-input mt-2" />{message && <span className="text-sm text-red-800">{message}</span>}</label>;
    })}
    <div className="grid gap-4 sm:grid-cols-2">
      <label>نقطه تمرکز افقی عکس (درصد)<input name="focusX" type="number" min="0" max="100" required defaultValue={value('focusX')} className="field-input mt-2" /></label>
      <label>نقطه تمرکز عمودی عکس (درصد)<input name="focusY" type="number" min="0" max="100" required defaultValue={value('focusY')} className="field-input mt-2" /></label>
    </div>
    <label>آخرین روز اعتبار اطلاعیه به وقت ایران (میلادی)<input name="expires" type="date" defaultValue={value('expires')} aria-invalid={Boolean(errors?.expires?.length)} className="field-input mt-2" />{errors?.expires?.map(message => <span className="block text-sm text-red-800" key={message}>{message}</span>)}</label>
  </fieldset>;
}

