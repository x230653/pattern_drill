/**
 * localStorage-based practice history manager.
 *
 * Each record: { sentence, recognizedText, score, category, timestamp }
 */

const STORAGE_KEY = 'pattern_drill_history';

/**
 * Retrieve all practice records (newest first).
 */
export const getPracticeHistory = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
};

/**
 * Save a single practice record.
 */
export const savePracticeRecord = ({ sentence, recognizedText, score, category }) => {
  const history = getPracticeHistory();
  history.unshift({
    sentence,
    recognizedText,
    score,
    category: category || '全部',
    timestamp: Date.now()
  });
  // Keep at most 200 records
  if (history.length > 200) history.length = 200;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
};

/**
 * Compute aggregate statistics from history.
 */
export const getStats = () => {
  const history = getPracticeHistory();
  if (history.length === 0) {
    return {
      totalCount: 0,
      averageScore: 0,
      bestScore: 0,
      recentScores: [],
      excellentCount: 0,
      goodCount: 0,
      needsWorkCount: 0
    };
  }

  const scores = history.map((r) => r.score);
  const total = scores.reduce((a, b) => a + b, 0);

  return {
    totalCount: history.length,
    averageScore: Math.round(total / history.length),
    bestScore: Math.max(...scores),
    recentScores: scores.slice(0, 20).reverse(), // oldest-to-newest for chart
    excellentCount: scores.filter((s) => s >= 80).length,
    goodCount: scores.filter((s) => s >= 50 && s < 80).length,
    needsWorkCount: scores.filter((s) => s < 50).length
  };
};

/**
 * Clear all history.
 */
export const clearHistory = () => {
  localStorage.removeItem(STORAGE_KEY);
};
