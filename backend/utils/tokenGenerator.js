import crypto from 'crypto';

export function generateSlug(title) {
  const base = String(title || 'poll')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base || 'poll'}-${suffix}`;
}

export function generateBrowserToken() {
  return crypto.randomBytes(24).toString('hex');
}
