import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { Participation } from './participation';
it('provides official contact when public email is unavailable without claiming to submit a request', () => {
 const html=renderToStaticMarkup(<Participation emailHref={null} />);
 expect(html).toContain('href="/fa/contact"');
 expect(html).not.toContain('mailto:');
 expect(html).not.toContain('type="submit"');
});
it('prepares a draft addressed to the configured official email', () => {
 const html=renderToStaticMarkup(<Participation emailHref="mailto:team@example.test" />);
 const link=html.match(/href="(mailto:[^"]+)"/)!;
 const url=new URL(link[1].replaceAll('&amp;','&'));
 expect(url.pathname).toBe('team@example.test');
 expect(url.searchParams.get('subject')).toContain('عضو باشگاه');
 expect(url.searchParams.get('body')).toContain('پاکسازی طبیعت');
});
