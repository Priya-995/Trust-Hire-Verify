export interface JDQualityResult {
  score: number;
  detail: string;
}

const GENERIC_BUZZWORDS = [
  "hardworking", "team player", "go-getter", "self-starter", "dynamic",
  "passionate", "enthusiastic", "motivated", "proactive", "result-oriented",
  "excellent communication", "fast learner", "quick learner", "multitasking",
  "work from home", "unlimited earning", "earn from home", "work at home",
  "great opportunity", "golden opportunity", "once in a lifetime",
];

const SPECIFICITY_MARKERS = [
  /responsib(?:ility|ilities)/i,
  /qualif(?:ication|ied|ications)/i,
  /requirement/i,
  /experience\s+(?:in|with)/i,
  /proficien(?:t|cy)\s+(?:in|with)/i,
  /knowledge\s+of/i,
  /bachelor|b\.(?:tech|sc|com|e\.)|m\.(?:tech|sc|ba)/i,
  /\d+\s*(?:\+|-)\s*year/i,
  /\bpython\b|\bjava\b|\breact\b|\bnode(?:\.js)?\b|\bsql\b|\baws\b|\bexcel\b/i,
  /apply\s+(?:online|at|via|through)\s+(?:our|the)?\s*(?:website|portal|link)/i,
];

export function checkJDQuality(text: string): JDQualityResult {
  const wordCount = text.trim().split(/\s+/).length;

  // Length score: <50 words = very sparse, 50-150 = minimal, 150-300 = decent, 300+ = substantial
  let lengthScore = 0;
  if (wordCount < 50) lengthScore = 0;
  else if (wordCount < 150) lengthScore = 3;
  else if (wordCount < 300) lengthScore = 6;
  else lengthScore = 10;

  // Buzzword penalty
  const lowerText = text.toLowerCase();
  let buzzwordCount = 0;
  for (const word of GENERIC_BUZZWORDS) {
    if (lowerText.includes(word)) buzzwordCount++;
  }
  const buzzwordPenalty = Math.min(buzzwordCount * 2, 6);

  // Specificity score
  let specificityScore = 0;
  for (const pattern of SPECIFICITY_MARKERS) {
    if (pattern.test(text)) specificityScore++;
  }
  const specificityPoints = Math.min(specificityScore * 2, 10);

  const rawScore = lengthScore + specificityPoints - buzzwordPenalty;
  const score = Math.max(0, Math.min(20, rawScore));

  let detail: string;
  if (score >= 16) {
    detail = `JD is specific and detailed (${wordCount} words, ${specificityScore} specificity markers) — high quality`;
  } else if (score >= 10) {
    detail = `JD has moderate detail (${wordCount} words, ${buzzwordCount} generic buzzwords detected)`;
  } else if (score >= 5) {
    detail = `JD is sparse with generic language (${wordCount} words, ${buzzwordCount} buzzwords, ${specificityScore} specificity markers)`;
  } else {
    detail = `JD is very short or entirely generic (${wordCount} words) — low quality signal`;
  }

  return { score, detail };
}
