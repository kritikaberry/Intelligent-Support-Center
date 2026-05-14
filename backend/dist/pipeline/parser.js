"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseCommunication = parseCommunication;
const uuid_1 = require("uuid");
/**
 * Normalize raw email/call inputs into a SupportCommunication.
 * Missing required fields are filled with defaults and the record is
 * flagged via metadata.needsReview = true so the support manager can revisit it.
 */
function parseCommunication(raw) {
    const missing = [];
    const customerEmail = raw.customerEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw.customerEmail)
        ? raw.customerEmail
        : (missing.push('customerEmail'), 'unknown@unknown.invalid');
    const subject = raw.subject && raw.subject.trim().length > 0
        ? raw.subject.trim()
        : (missing.push('subject'), '(no subject)');
    const content = raw.content && raw.content.trim().length > 0
        ? raw.content.trim()
        : (missing.push('content'), '(no content provided)');
    const timestamp = raw.timestamp ? new Date(raw.timestamp) : new Date();
    const metadata = { ...(raw.metadata ?? {}) };
    if (missing.length) {
        metadata.needsReview = true;
        metadata.missingFields = missing;
    }
    return {
        id: (0, uuid_1.v4)(),
        source: raw.source,
        timestamp,
        customerEmail,
        customerName: raw.customerName,
        subject,
        content,
        metadata,
    };
}
//# sourceMappingURL=parser.js.map