// Central API configuration.
//
// - VITE_API_URL (build-time) wins if set.
// - When the app is served from the same host as the API (api.shivamg.me or the EC2 box)
//   or from `vite dev` (which proxies /api), requests are same-origin -> ''.
// - When the app is served from another host (e.g. the Render static site) we call the public API.
const PUBLIC_API = 'https://api.shivamg.me';

const resolveApiBase = () => {
  const fromEnv = import.meta.env.VITE_API_URL;
  if (typeof fromEnv === 'string') return fromEnv.replace(/\/$/, '');
  if (typeof window === 'undefined') return PUBLIC_API;
  const host = window.location.hostname;
  const sameOriginHosts = ['localhost', '127.0.0.1', 'api.shivamg.me', '3.238.239.123'];
  return sameOriginHosts.includes(host) ? '' : PUBLIC_API;
};

export const API_BASE = resolveApiBase();
export const apiUrl = (path) => `${API_BASE}${path}`;
