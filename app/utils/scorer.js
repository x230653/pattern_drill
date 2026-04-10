export const calculateScore = (original, spoken) => {
  const cleanOriginal = original.toLowerCase().replace(/[^\w\s]/g, '').trim();
  const cleanSpoken = spoken.toLowerCase().replace(/[^\w\s]/g, '').trim();

  if (!cleanSpoken || !cleanOriginal) return 0;
  
  const distance = getLevenshteinDistance(cleanOriginal, cleanSpoken);
  const maxLength = Math.max(cleanOriginal.length, cleanSpoken.length);
  
  if (maxLength === 0) return 0;
  
  const score = Math.max(0, (1 - distance / maxLength) * 100);
  return Math.round(score);
};

const getLevenshteinDistance = (a, b) => {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const matrix = Array(b.length + 1).fill(null).map(() => Array(a.length + 1).fill(null));

  for (let i = 0; i <= a.length; i++) matrix[0][i] = i;
  for (let j = 0; j <= b.length; j++) matrix[j][0] = j;

  for (let j = 1; j <= b.length; j++) {
    for (let i = 1; i <= a.length; i++) {
      const indicator = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[j][i] = Math.min(
        matrix[j][i - 1] + 1, // deletion
        matrix[j - 1][i] + 1, // insertion
        matrix[j - 1][i - 1] + indicator // substitution
      );
    }
  }

  return matrix[b.length][a.length];
};
