import {expect, test} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {DestinationExplorer} from './destination-explorer';
import {DestinationSearch} from './destination-search';
import {parseDestinationQuery} from '../../modules/destinations/domain/discovery';
import {readMapConfig} from '../../modules/destinations/map-config';
import type {DestinationDiscovery, PublicDestination} from '../../modules/destinations/infrastructure/published';

const item = {
  id: 'test-city', href: '/fa/destinations/test-city', title: 'شهر آزمایشی',
  introduction: 'معرفی مقصد', kind: 'CITY', categories: [], media: [],
  location: {mode: 'HIDDEN'}, geography: {country: {id: 'iran', name: 'ایران'}},
} as unknown as PublicDestination;
const discovery: DestinationDiscovery = {
  invalid: false, total: 1, pageSize: 12, items: [item], markers: [], truncated: false,
  sections: [
    {key: 'popular', title: 'مقاصد پیشنهادی', href: '/fa/destinations', items: [item]},
    {key: 'season', title: 'مناسب این فصل', href: '/fa/destinations?season=now', items: []},
  ],
};

test('overview reserves six banners and shows one recommended collection without repeating the results grid', () => {
  const query = parseDestinationQuery({}, new Date('2026-12-05'));
  const html = renderToStaticMarkup(<DestinationExplorer discovery={discovery} query={query} overview mapConfig={readMapConfig()} />);
  expect(html.match(/data-promo-slot=/g)).toHaveLength(6);
  expect(html.match(/class="destination-card"/g)).toHaveLength(1);
  expect(html).not.toContain('id="destination-results"');
  expect(html).not.toContain('id="discover-season"');
  expect(html).toContain('/fa/destinations?view=list');
});

test('filtered results have no overview banners and category links retain the existing search', () => {
  const query = parseDestinationQuery({q: 'تهران', category: 'historical'}, new Date('2026-12-05'));
  const html = renderToStaticMarkup(<DestinationExplorer discovery={discovery} query={query} mapConfig={readMapConfig()} />);
  expect(html).toContain('id="destination-results"');
  expect(html).not.toContain('data-promo-slot');
  expect(html).toContain('aria-label="حذف فیلتر تهران"');
  expect(html).toContain('category=photography');
  expect(html).toContain('q=%D8%AA%D9%87%D8%B1%D8%A7%D9%86');
});

test('search preserves season and validated bounds while removing stale page numbers on submit', () => {
  const query = parseDestinationQuery({season: 'now', page: '2', view: 'map', area: '1', west: '40', east: '60', south: '20', north: '40'}, new Date('2026-12-05'));
  const html = renderToStaticMarkup(<DestinationSearch query={query} places={[]} />);
  expect(html).toContain('name="west" value="40"');
  expect(html).toContain('name="view" value="map"');
  expect(html).toContain('value="now" selected=""');
  expect(html).not.toContain('name="page"');
});
