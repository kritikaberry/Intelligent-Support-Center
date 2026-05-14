"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEMO_USERS = void 0;
exports.makeToken = makeToken;
exports.requireAuth = requireAuth;
exports.optionalAuth = optionalAuth;
/**
 * Mock authentication. Any non-empty bearer token is accepted and decoded
 * as `<userId>:<role>`. The seeded demo credentials are exposed via
 * `POST /api/auth/login`. This is intentionally simple — replace with a real
 * IdP integration when ready.
 */
exports.DEMO_USERS = {
    manager: {
        id: 'mgr-001',
        name: 'Sam Manager',
        email: 'sam.manager@isc.support',
        role: 'support_manager',
    },
    agent: {
        id: 'sm-001',
        name: 'Ava Patel',
        email: 'ava@isc.support',
        role: 'support_member',
    },
};
function makeToken(user) {
    return `${user.id}:${user.role}:${user.name}:${user.email}`;
}
function decode(token) {
    const parts = token.split(':');
    if (parts.length < 4)
        return null;
    const [id, role, name, email] = parts;
    if (role !== 'support_manager' && role !== 'support_member')
        return null;
    return { id, role, name, email };
}
function requireAuth(req, res, next) {
    const header = req.headers.authorization;
    if (!header || !header.toLowerCase().startsWith('bearer ')) {
        res.status(401).json({ error: 'missing bearer token' });
        return;
    }
    const token = header.slice(7).trim();
    const user = decode(token);
    if (!user) {
        res.status(401).json({ error: 'invalid token' });
        return;
    }
    req.user = user;
    next();
}
function optionalAuth(req, _res, next) {
    const header = req.headers.authorization;
    if (header && header.toLowerCase().startsWith('bearer ')) {
        const user = decode(header.slice(7).trim());
        if (user)
            req.user = user;
    }
    next();
}
//# sourceMappingURL=auth.js.map