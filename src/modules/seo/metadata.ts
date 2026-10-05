import type { Metadata } from 'next';
import { routePolicy } from './route-policy';
export function pageMetadata(path: string, title: string): Metadata {
  const policy = routePolicy(path, process.env.APP_URL ?? 'http://localhost:3000');
  return { title: `${title} | TRAVELI`, alternates: { canonical: policy.canonical }, robots: { index: policy.index, follow: policy.index } };
}
