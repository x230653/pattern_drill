/**
 * Word-level diff between the original sentence and the spoken (recognized) sentence.
 *
 * Uses a Longest Common Subsequence (LCS) approach on word arrays to produce
 * a list of tokens, each tagged with a status:
 *   - correct : word matches
 *   - wrong   : word was substituted (original word shown, spoken word attached)
 *   - missing : word was in the original but not spoken
 *   - extra   : word was spoken but not in the original
 */

const clean = (text) =>
  text
    .toLowerCase()
    .replace(/[^\w\s']/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

/**
 * Build LCS table for two word arrays
 */
const buildLCSTable = (a, b) => {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }
  return dp;
};

/**
 * Back-trace the LCS table to produce a diff result.
 *
 * @param {string} original  – the target sentence
 * @param {string} spoken    – the recognized sentence
 * @returns {Array<{word: string, status: 'correct'|'wrong'|'missing'|'extra', spoken?: string}>}
 */
export const diffWords = (original, spoken) => {
  const a = clean(original);
  const b = clean(spoken);

  if (a.length === 0 && b.length === 0) return [];
  if (a.length === 0) return b.map((w) => ({ word: w, status: 'extra' }));
  if (b.length === 0) return a.map((w) => ({ word: w, status: 'missing' }));

  const dp = buildLCSTable(a, b);
  const result = [];

  let i = a.length;
  let j = b.length;

  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && a[i - 1] === b[j - 1]) {
      // Match
      result.unshift({ word: a[i - 1], status: 'correct' });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      // Extra word spoken
      result.unshift({ word: b[j - 1], status: 'extra' });
      j--;
    } else {
      // Missing word from original
      result.unshift({ word: a[i - 1], status: 'missing' });
      i--;
    }
  }

  return result;
};
