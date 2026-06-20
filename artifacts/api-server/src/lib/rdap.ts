import { logger } from "./logger";

export interface DomainAgeResult {
  domain: string;
  ageDays: number | null;
  score: number;
  detail: string;
}

function extractDomain(text: string): string | null {
  const urlRegex = /https?:\/\/([a-zA-Z0-9.-]+)/;
  const match = text.match(urlRegex);
  if (match) return match[1].replace(/^www\./, "");

  const bareRegex = /\b([a-zA-Z0-9-]+\.[a-zA-Z]{2,}(?:\.[a-zA-Z]{2,})?)\b/;
  const bareMatch = text.match(bareRegex);
  if (bareMatch && !bareMatch[1].includes("@")) return bareMatch[1];
  return null;
}

export async function checkDomain(text: string): Promise<DomainAgeResult & { domain: string | null }> {
  const domain = extractDomain(text);
  if (!domain) {
    return {
      domain: null,
      ageDays: null,
      score: 10,
      detail: "No domain detected in input — scored as neutral",
    };
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`https://rdap.org/domain/${domain}`, {
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) throw new Error(`RDAP responded ${res.status}`);
    const data = await res.json() as Record<string, unknown>;

    let registrationDate: string | null = null;
    if (Array.isArray(data.events)) {
      for (const event of data.events as Array<{ eventAction: string; eventDate: string }>) {
        if (event.eventAction === "registration" && event.eventDate) {
          registrationDate = event.eventDate;
          break;
        }
      }
    }

    if (!registrationDate) {
      return {
        domain,
        ageDays: null,
        score: 10,
        detail: `Couldn't verify domain age for ${domain} — scored as neutral`,
      };
    }

    const regDate = new Date(registrationDate);
    const ageDays = Math.floor((Date.now() - regDate.getTime()) / (1000 * 60 * 60 * 24));

    let score: number;
    if (ageDays < 180) {
      score = 0;
    } else if (ageDays < 365) {
      score = 10;
    } else {
      score = 20;
    }

    return {
      domain,
      ageDays,
      score,
      detail: ageDays < 180
        ? `Domain ${domain} registered only ${ageDays} days ago — very new domain`
        : ageDays < 365
          ? `Domain ${domain} is ${ageDays} days old — relatively new`
          : `Domain ${domain} is ${Math.floor(ageDays / 365)} year(s) old — established`,
    };
  } catch (err) {
    logger.warn({ err, domain }, "RDAP lookup failed");
    return {
      domain,
      ageDays: null,
      score: 10,
      detail: `Couldn't verify domain age for ${domain} — scored as neutral`,
    };
  }
}
