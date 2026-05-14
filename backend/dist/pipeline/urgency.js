"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.detectUrgency = detectUrgency;
const CRITICAL_KEYWORDS = [
    'outage',
    'down',
    'production',
    'emergency',
    'critical',
    'urgent!!',
    'cannot login',
    "can't login",
    'data loss',
    'security',
    'breach',
    'hacked',
    'payment failed',
    'lost money',
];
const HIGH_KEYWORDS = [
    'urgent',
    'asap',
    'immediately',
    'broken',
    'crash',
    'blocker',
    'blocking',
    'major',
    'severe',
    'cannot',
    "can't",
];
const LOW_KEYWORDS = [
    'whenever',
    'no rush',
    'low priority',
    'when you have time',
    'feature request',
    'suggestion',
    'feedback',
    'question',
];
/**
 * Pure-function urgency classifier.
 * Returns Medium on empty input.
 */
function detectUrgency(content) {
    if (!content || content.trim().length === 0)
        return 'Medium';
    const lc = content.toLowerCase();
    if (CRITICAL_KEYWORDS.some(k => lc.includes(k)))
        return 'Critical';
    if (HIGH_KEYWORDS.some(k => lc.includes(k)))
        return 'High';
    if (LOW_KEYWORDS.some(k => lc.includes(k)))
        return 'Low';
    return 'Medium';
}
//# sourceMappingURL=urgency.js.map