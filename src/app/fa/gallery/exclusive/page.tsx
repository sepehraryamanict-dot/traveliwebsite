import Gallery, { type GalleryProps, generateMetadata as galleryMetadata } from '../page';
export const dynamic = 'force-dynamic';
function collectionProps(props: GalleryProps): GalleryProps {
  return { searchParams: props.searchParams.then(query => ({ ...query, access: 'exclusive' })) };
}
export async function generateMetadata(props: GalleryProps) {
  const metadata = await galleryMetadata(collectionProps(props));
  return { ...metadata, alternates: { canonical: '/fa/gallery/exclusive' }, openGraph: { ...metadata.openGraph, url: '/fa/gallery/exclusive' } };
}
export default function Collection(props: GalleryProps) { return Gallery(collectionProps(props)); }
