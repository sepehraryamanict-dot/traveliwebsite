import type { Metadata } from 'next';
import { routePolicy } from './route-policy';
export function pageMetadata(path: string, title: string, options: { filtered?: boolean } = {}): Metadata {
  const policy = routePolicy(path, process.env.APP_URL ?? 'http://localhost:3000');
  const index = policy.index && !options.filtered;
  return { title: `${title} | TRAVELI`, alternates: { canonical: policy.canonical }, robots: { index, follow: index } };
}
