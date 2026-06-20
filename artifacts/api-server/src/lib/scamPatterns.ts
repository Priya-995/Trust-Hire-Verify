export interface ScamFlag {
  label: string;
  severity: "low" | "medium" | "high" | "critical";
}

export interface ScamPatternResult {
  score: number;
  autoHighRisk: boolean;
  flags: ScamFlag[];
}

const REGISTRATION_FEE_PATTERNS = [
  /registration\s*fee/gi,
  /security\s*deposit/gi,
  /training\s*(?:fee|charge|cost)/gi,
  /joining\s*fee/gi,
  /(?:pay|deposit|submit)\s*(?:first|before|advance)\s*(?:to|for)\s*(?:join|start|get)/gi,
  /refundable\s*deposit/gi,
  /processing\s*fee/gi,
  /kit\s*(?:charge|cost|fee)/gi,
];

const GUARANTEED_INCOME_PATTERNS = [
  /guaranteed\s*(?:income|salary|earning|money|profit)/gi,
  /guaranteed\s*[0-9,₹]+/gi,
  /100%\s*guaranteed/gi,
  /earn\s*(?:up\s*to\s*)?₹?\s*[0-9,]+\s*(?:per|\/)\s*day\s*(?:without|no)\s*experience/gi,
];

const NO_EXPERIENCE_PATTERNS = [
  /no\s*(?:prior\s*)?experience\s*(?:needed|required|necessary)/gi,
  /freshers?\s*(?:and|&)\s*housewives?\s*welcome/gi,
  /anyone\s*can\s*(?:apply|join|work)/gi,
  /work\s*from\s*home.*(?:earn|₹)[0-9,]+.*(?:per|\/)\s*day/gi,
  /earn\s*₹?\s*[0-9,]+\s*(?:per|\/)\s*day.*no\s*experience/gi,
];

const PERSONAL_EMAIL_ONLY_PATTERNS = [
  /(?:send|mail|email|contact|apply|submit).*(?:to|at)\s*[\w.]+@(?:gmail|yahoo|hotmail|outlook|rediffmail)\.com/gi,
];

const WHATSAPP_ONLY_PATTERNS = [
  /(?:contact|call|message|whatsapp|wa\.me).*(?:only|exclusively).*(?:for\s*(?:details|info|application|apply))?/gi,
  /whatsapp\s*only/gi,
  /no\s*calls?\s*only\s*whatsapp/gi,
];

function checkPersonalEmailOnly(text: string): boolean {
  const personalEmailMatch = /[\w.]+@(?:gmail|yahoo|hotmail|outlook|rediffmail)\.com/gi.test(text);
  if (!personalEmailMatch) return false;
  // Check if there's also a company domain email
  const companyEmailMatch = /[\w.]+@(?!gmail|yahoo|hotmail|outlook|rediffmail)\w+\.\w+/gi.test(text);
  return !companyEmailMatch;
}

function checkWhatsAppOnly(text: string): boolean {
  const lower = text.toLowerCase();
  const hasWhatsApp = lower.includes("whatsapp") || lower.includes("wa.me");
  if (!hasWhatsApp) return false;
  const hasPhone = /\b(?:call|phone|tel|landline)\b/gi.test(text);
  const hasEmail = /[\w.]+@(?!gmail|yahoo|hotmail)\w+\.\w+/gi.test(text);
  const hasWebsite = /(?:visit|check|apply\s*at|apply\s*on|apply\s*via)\s*(?:our|the)?\s*(?:website|site|portal)/gi.test(text);
  return !hasPhone && !hasEmail && !hasWebsite;
}

export function checkScamPatterns(text: string): ScamPatternResult {
  const flags: ScamFlag[] = [];
  let autoHighRisk = false;

  for (const pattern of REGISTRATION_FEE_PATTERNS) {
    if (pattern.test(text)) {
      flags.push({
        label: "Registration fee / security deposit / training charge mentioned",
        severity: "critical",
      });
      autoHighRisk = true;
      break;
    }
  }

  for (const pattern of GUARANTEED_INCOME_PATTERNS) {
    if (pattern.test(text)) {
      flags.push({
        label: "Guaranteed income promised — no legitimate employer guarantees income",
        severity: "high",
      });
      break;
    }
  }

  for (const pattern of NO_EXPERIENCE_PATTERNS) {
    if (pattern.test(text)) {
      flags.push({
        label: "\"No experience needed\" with high pay claim — common scam signal",
        severity: "high",
      });
      break;
    }
  }

  if (checkPersonalEmailOnly(text)) {
    flags.push({
      label: "Personal email only (Gmail/Yahoo) with no company domain — unprofessional",
      severity: "medium",
    });
  }

  if (checkWhatsAppOnly(text)) {
    flags.push({
      label: "WhatsApp-only contact channel with no other communication method",
      severity: "medium",
    });
  }

  const score = autoHighRisk || flags.length > 2 ? 0 : flags.length === 0 ? 20 : flags.length === 1 ? 15 : 10;

  return { score, autoHighRisk, flags };
}
