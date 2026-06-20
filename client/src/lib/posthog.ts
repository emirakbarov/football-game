// client/src/lib/posthog.ts
import posthog from 'posthog-js';

const key = import.meta.env.VITE_POSTHOG_KEY;
const host = import.meta.env.VITE_POSTHOG_HOST || 'https://app.posthog.com';

export function initPostHog() {
  if (!key) return;
  posthog.init(key, {
    api_host: host,
    capture_pageview: true,
    autocapture: false,
    persistence: 'localStorage',
  });
}

export function track(event: string, properties?: Record<string, unknown>) {
  if (!key) return;
  posthog.capture(event, properties);
}

export function identify(userId: string, traits?: Record<string, unknown>) {
  if (!key) return;
  posthog.identify(userId, traits);
}
