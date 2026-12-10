const exact = new Map(Object.entries({
  '/api/auth/register':'register','/api/auth/login':'login','/api/auth/me':'me',
  '/api/events':'events','/api/events/search':'search','/api/discover':'discover',
  '/api/bookings/me':'mine','/api/venues':'venues','/api/admin/analytics':'analytics',
  '/api/media/upload':'upload','/api/health':'health'
}));
const dynamic = [
  [/^\/api\/events\/([\w-]+)\/book$/, 'book','id'],
  [/^\/api\/events\/([\w-]+)\/add-seats$/, 'addSeats','id'],
  [/^\/api\/bookings\/([\w-]+)\/cancel$/, 'cancel','id'],
  [/^\/api\/events\/([\w-]+)$/, 'event','id'],
  [/^\/api\/media\/(events\/[a-f0-9-]+\.(?:jpg|png|webp))$/, 'media','_splat']
];
export function matchRoute(path) {
  const clean = path.replace(/\/+$/, '') || '/';
  const name = exact.get(clean);
  if (name) return {name,params:{}};
  for (const [pattern, route, param] of dynamic) {
    const match = clean.match(pattern);
    if (match) return {name:route,params:{[param]:match[1]}};
  }
  return null;
}
