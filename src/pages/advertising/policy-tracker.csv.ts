// The tracker's data as CSV (Dataset distribution of /advertising/policy-tracker/).
import type { APIRoute } from 'astro';
import changes from '../../data/policy-changes.json';

const cell = (v: string) => `"${v.replace(/"/g, '""')}"`;
export const GET: APIRoute = () => {
  const head = ['date', 'platform', 'kind', 'verticals', 'title', 'what_changed', 'what_to_do', 'source_title', 'source_url', 'source_opened'];
  const rows = changes.map((c) => [c.date, c.platform, c.kind, c.verticals.join('; '), c.title, c.what, c.means, c.source.title, c.source.url, c.source.accessed].map(cell).join(','));
  return new Response([head.join(','), ...rows].join('\n') + '\n', { headers: { 'Content-Type': 'text/csv; charset=utf-8' } });
};
