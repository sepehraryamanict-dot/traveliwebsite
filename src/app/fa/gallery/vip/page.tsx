import Gallery, { type GalleryProps, generateMetadata as galleryMetadata } from '../page';
export const dynamic = 'force-dynamic';
function collectionProps(props: GalleryProps): GalleryProps {
  return { searchParams: props.searchParams.then(query => ({ ...query, access: 'vip' })) };
}
export async function generateMetadata(props: GalleryProps) {
  const metadata = await galleryMetadata(collectionProps(props));
  return { ...metadata, alternates: { canonical: '/fa/gallery/vip' }, openGraph: { ...metadata.openGraph, url: '/fa/gallery/vip' } };
}
export default function Collection(props: GalleryProps) { return Gallery(collectionProps(props)); }
