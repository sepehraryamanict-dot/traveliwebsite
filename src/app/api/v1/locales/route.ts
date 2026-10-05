export async function GET() {
  return Response.json({ locales: [{ locale_code: 'fa', launch_state: 'LIVE', default_route: '/fa', seo_indexable: true }, { locale_code: 'en', launch_state: 'COMING_SOON', default_route: '/en/coming-soon', seo_indexable: false }] });
}
