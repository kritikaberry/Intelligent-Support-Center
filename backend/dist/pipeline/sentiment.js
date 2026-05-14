"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.analyzeSentiment = analyzeSentiment;
const POSITIVE_WORDS = [
    'thank',
    'thanks',
    'great',
    'love',
    'awesome',
    'amazing',
    'excellent',
    'perfect',
    'happy',
    'pleased',
    'fantastic',
    'wonderful',
    'good',
];
const NEGATIVE_WORDS = [
    'angry',
    'frustrated',
    'upset',
    'broken',
    'bug',
    'crash',
    'fail',
    'failed',
    'failing',
    'horrible',
    'terrible',
    'awful',
    'unacceptable',
    'disappointed',
    'unhappy',
    'never',
    'cant',
    "can't",
    'cannot',
    'useless',
    'worst',
    'hate',
    'ridiculous',
    'refund',
    'cancel',
    'stuck',
    'issue',
    'problem',
    'error',
];
const BOOSTERS = ['very', 'extremely', 'really', 'super', 'so', 'completely'];
/**
 * Pure-function sentiment analyzer. Returns 0/Neutral on empty content.
 * Designed so an ML-based implementation can be swapped in later.
 */
function analyzeSentiment(content) {
    if (!content || content.trim().length === 0) {
        return { score: 0, category: 'Neutral' };
    }
    const tokens = content
        .toLowerCase()
        .replace(/[^a-z'\s]/g, ' ')
        .split(/\s+/)
        .filter(Boolean);
    let score = 0;
    for (let i = 0; i < tokens.length; i++) {
        const word = tokens[i];
        const prev = i > 0 ? tokens[i - 1] : '';
        const booster = BOOSTERS.includes(prev) ? 1.5 : 1;
        if (POSITIVE_WORDS.includes(word))
            score += 0.3 * booster;
        if (NEGATIVE_WORDS.includes(word))
            score -= 0.3 * booster;
    }
    // Exclamation marks intensify whichever direction we're heading
    const exclaim = (content.match(/!/g) || []).length;
    if (score !== 0)
        score += Math.sign(score) * Math.min(0.3, exclaim * 0.05);
    // Clamp
    const clamped = Math.max(-1, Math.min(1, score));
    const rounded = Math.round(clamped * 100) / 100;
    let category = 'Neutral';
    if (rounded > 0.2)
        category = 'Positive';
    else if (rounded < -0.2)
        category = 'Negative';
    return { score: rounded, category };
}
//# sourceMappingURL=sentiment.js.map