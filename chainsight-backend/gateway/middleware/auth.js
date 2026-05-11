const { logger } = require('../utils/logger');

/**
 * Cognito JWT verification middleware.
 *
 * In production: validates the JWT against AWS Cognito's JWKS endpoint.
 * In development (NODE_ENV != production): accepts any Bearer token and decodes
 * the payload without signature verification, so you can test without Cognito.
 *
 * Production setup:
 *   npm install jwks-rsa jsonwebtoken
 *   Set env vars: COGNITO_USER_POOL_ID, COGNITO_REGION
 */

async function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid Authorization header' });
  }

  const token = authHeader.split(' ')[1];

  // ── Development mode: decode without verification ────────
  if (process.env.NODE_ENV !== 'production') {
    try {
      const [, payloadB64] = token.split('.');
      const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString());
      req.user = payload;
      return next();
    } catch {
      return res.status(401).json({ error: 'Invalid token format' });
    }
  }

  // ── Production mode: verify against Cognito JWKS ────────
  try {
    // Dynamically import to keep dev dependency-free
    const jwksClient = require('jwks-rsa');
    const jwt        = require('jsonwebtoken');

    const poolId = process.env.COGNITO_USER_POOL_ID;
    const region = process.env.COGNITO_REGION || process.env.AWS_REGION || 'ap-southeast-1';
    const issuer = `https://cognito-idp.${region}.amazonaws.com/${poolId}`;

    const client = jwksClient({
      jwksUri: `${issuer}/.well-known/jwks.json`,
      cache: true, cacheMaxEntries: 5, cacheMaxAge: 600000,
    });

    const decoded = jwt.decode(token, { complete: true });
    if (!decoded?.header?.kid) return res.status(401).json({ error: 'Invalid token' });

    const key = await client.getSigningKey(decoded.header.kid);
    const publicKey = key.getPublicKey();

    const payload = jwt.verify(token, publicKey, {
      issuer,
      algorithms: ['RS256'],
    });

    req.user = payload;
    next();
  } catch (err) {
    logger.warn(`Token verification failed: ${err.message}`);
    res.status(401).json({ error: 'Token invalid or expired' });
  }
}

// RBAC helper — attach to routes requiring a specific Cognito group
function requireGroup(...groups) {
  return (req, res, next) => {
    const userGroups = req.user?.['cognito:groups'] || [];
    const hasGroup   = groups.some(g => userGroups.includes(g));
    if (!hasGroup) return res.status(403).json({ error: `Requires one of groups: ${groups.join(', ')}` });
    next();
  };
}

module.exports = { verifyToken, requireGroup };
