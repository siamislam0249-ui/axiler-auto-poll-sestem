import crypto from 'crypto';

export function hashIp(ip) {
  const secret = process.env.IP_HASH_SECRET || 'dev-ip-hash-secret';
  const normalized = (ip || 'unknown').replace(/^::ffff:/, '').trim();
  return crypto.createHmac('sha256', secret).update(normalized).digest('hex');
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}
