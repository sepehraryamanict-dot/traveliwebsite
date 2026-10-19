import { ContentList } from '../../../components/content/content-list';
import { pageMetadata } from '../../../modules/seo/metadata';
export const dynamic = 'force-dynamic';
export const metadata = pageMetadata('/fa/tours', 'پیشنهادهای سفر');
export default function Tours() { return <ContentList kind="tours" title="پیشنهادهای سفر" />; }
