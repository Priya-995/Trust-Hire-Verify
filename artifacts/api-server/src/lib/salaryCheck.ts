export interface SalaryCheckResult {
  score: number;
  detail: string;
  inflationSignal: boolean;
}

type CityTier = "metro" | "tier2" | "tier3";

interface SalaryRange {
  min: number;
  max: number;
}

const SALARY_BENCHMARKS: Record<string, Record<CityTier, SalaryRange>> = {
  "software engineer intern": { metro: { min: 8000, max: 30000 }, tier2: { min: 5000, max: 20000 }, tier3: { min: 3000, max: 15000 } },
  "software developer intern": { metro: { min: 8000, max: 30000 }, tier2: { min: 5000, max: 20000 }, tier3: { min: 3000, max: 15000 } },
  "web developer intern": { metro: { min: 6000, max: 25000 }, tier2: { min: 4000, max: 18000 }, tier3: { min: 3000, max: 12000 } },
  "data analyst intern": { metro: { min: 8000, max: 25000 }, tier2: { min: 5000, max: 18000 }, tier3: { min: 3000, max: 12000 } },
  "data science intern": { metro: { min: 10000, max: 30000 }, tier2: { min: 6000, max: 20000 }, tier3: { min: 4000, max: 15000 } },
  "sales executive": { metro: { min: 15000, max: 40000 }, tier2: { min: 10000, max: 30000 }, tier3: { min: 8000, max: 22000 } },
  "business development executive": { metro: { min: 15000, max: 45000 }, tier2: { min: 10000, max: 30000 }, tier3: { min: 8000, max: 22000 } },
  "data entry": { metro: { min: 8000, max: 18000 }, tier2: { min: 6000, max: 14000 }, tier3: { min: 4000, max: 10000 } },
  "content writer": { metro: { min: 10000, max: 30000 }, tier2: { min: 7000, max: 22000 }, tier3: { min: 5000, max: 15000 } },
  "digital marketing": { metro: { min: 12000, max: 35000 }, tier2: { min: 8000, max: 25000 }, tier3: { min: 5000, max: 18000 } },
  "customer support": { metro: { min: 12000, max: 28000 }, tier2: { min: 9000, max: 20000 }, tier3: { min: 7000, max: 15000 } },
  "hr intern": { metro: { min: 6000, max: 15000 }, tier2: { min: 4000, max: 12000 }, tier3: { min: 3000, max: 8000 } },
  "marketing intern": { metro: { min: 6000, max: 15000 }, tier2: { min: 4000, max: 12000 }, tier3: { min: 3000, max: 8000 } },
  "graphic designer": { metro: { min: 12000, max: 35000 }, tier2: { min: 8000, max: 25000 }, tier3: { min: 5000, max: 18000 } },
  "telecaller": { metro: { min: 10000, max: 22000 }, tier2: { min: 8000, max: 18000 }, tier3: { min: 6000, max: 14000 } },
  "field sales": { metro: { min: 12000, max: 30000 }, tier2: { min: 10000, max: 25000 }, tier3: { min: 8000, max: 18000 } },
  "accountant": { metro: { min: 15000, max: 40000 }, tier2: { min: 10000, max: 30000 }, tier3: { min: 8000, max: 22000 } },
  "fresher": { metro: { min: 12000, max: 25000 }, tier2: { min: 8000, max: 18000 }, tier3: { min: 6000, max: 14000 } },
};

const METRO_CITIES = ["mumbai", "delhi", "bangalore", "bengaluru", "hyderabad", "chennai", "pune", "kolkata", "gurugram", "noida"];
const TIER2_CITIES = ["jaipur", "lucknow", "ahmedabad", "surat", "nagpur", "indore", "bhopal", "chandigarh", "coimbatore", "kochi", "patna", "ranchi"];

function detectCityTier(text: string): CityTier {
  const lower = text.toLowerCase();
  for (const city of METRO_CITIES) {
    if (lower.includes(city)) return "metro";
  }
  for (const city of TIER2_CITIES) {
    if (lower.includes(city)) return "tier2";
  }
  return "metro"; // default to metro for unknown cities
}

function extractSalary(text: string): number | null {
  const patterns = [
    /(?:rs\.?|inr|₹)\s*([0-9,]+)\s*(?:\/|-|per)?\s*(?:month|mon|pm|mo)/gi,
    /([0-9,]+)\s*(?:\/|-|per)?\s*(?:month|mon|pm|mo)\s*(?:rs\.?|inr|₹)/gi,
    /(?:salary|ctc|stipend|pay)[^0-9]*([0-9,]+)\s*(?:k)?/gi,
    /₹\s*([0-9,]+)\s*(?:k)?/gi,
    /([0-9,]+)\s*per\s*(?:day|daily)/gi,
  ];

  for (const pattern of patterns) {
    pattern.lastIndex = 0;
    const match = pattern.exec(text);
    if (match) {
      const raw = match[1].replace(/,/g, "");
      let num = parseInt(raw, 10);
      // Handle "per day" conversions (multiply by 26 working days)
      if (pattern.source.includes("day")) {
        num = num * 26;
      }
      // Handle "k" suffix
      if (match[0].toLowerCase().includes("k") && num < 1000) {
        num = num * 1000;
      }
      if (num > 100 && num < 10000000) return num;
    }
  }
  return null;
}

function detectRole(text: string): string | null {
  const lower = text.toLowerCase();
  const roles = Object.keys(SALARY_BENCHMARKS);
  // Sort by length descending so more specific roles match first
  roles.sort((a, b) => b.length - a.length);
  for (const role of roles) {
    if (lower.includes(role)) return role;
  }
  return null;
}

export function checkSalary(text: string): SalaryCheckResult {
  const salary = extractSalary(text);
  if (salary === null) {
    return {
      score: 10,
      detail: "No salary mentioned — scored as neutral (absence not penalized)",
      inflationSignal: false,
    };
  }

  const role = detectRole(text);
  const cityTier = detectCityTier(text);

  if (!role) {
    return {
      score: 15,
      detail: `Salary of ₹${salary.toLocaleString("en-IN")}/month detected but role not matched to benchmark — partial score`,
      inflationSignal: false,
    };
  }

  const benchmark = SALARY_BENCHMARKS[role][cityTier];
  const inflationThreshold = benchmark.max * 3;

  if (salary > inflationThreshold) {
    return {
      score: 0,
      detail: `Salary ₹${salary.toLocaleString("en-IN")}/month for "${role}" in ${cityTier} is ${Math.round(salary / benchmark.max)}x above benchmark max of ₹${benchmark.max.toLocaleString("en-IN")} — inflation signal`,
      inflationSignal: true,
    };
  }

  if (salary >= benchmark.min && salary <= benchmark.max) {
    return {
      score: 20,
      detail: `Salary ₹${salary.toLocaleString("en-IN")}/month for "${role}" is within expected range (₹${benchmark.min.toLocaleString("en-IN")}–₹${benchmark.max.toLocaleString("en-IN")})`,
      inflationSignal: false,
    };
  }

  if (salary < benchmark.min) {
    return {
      score: 10,
      detail: `Salary ₹${salary.toLocaleString("en-IN")}/month for "${role}" is below benchmark — may indicate contract/part-time role`,
      inflationSignal: false,
    };
  }

  // Between max and inflationThreshold (1x-3x)
  return {
    score: 10,
    detail: `Salary ₹${salary.toLocaleString("en-IN")}/month for "${role}" is above typical range — verify role seniority`,
    inflationSignal: false,
  };
}
