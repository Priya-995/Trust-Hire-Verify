import { logger } from "./logger";

export interface GitHubStats {
  username: string;
  publicRepos: number;
  topLanguages: string[];
  recentActivityCount: number;
  fetchedSuccessfully: boolean;
  errorMessage: string | null;
}

interface GitHubRepo {
  language: string | null;
  fork: boolean;
}

export async function fetchGitHubStats(username: string): Promise<GitHubStats> {
  const token = process.env.GITHUB_TOKEN;
  const headers: Record<string, string> = {
    Accept: "application/vnd.github.v3+json",
    "User-Agent": "TrustHire/1.0",
  };
  if (token) {
    headers["Authorization"] = `token ${token}`;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    const [reposRes, eventsRes] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated`, {
        headers,
        signal: controller.signal,
      }),
      fetch(`https://api.github.com/users/${encodeURIComponent(username)}/events?per_page=30`, {
        headers,
        signal: controller.signal,
      }),
    ]);
    clearTimeout(timeout);

    if (reposRes.status === 404) {
      return {
        username,
        publicRepos: 0,
        topLanguages: [],
        recentActivityCount: 0,
        fetchedSuccessfully: false,
        errorMessage: `GitHub user @${username} not found`,
      };
    }

    if (!reposRes.ok) {
      throw new Error(`GitHub API error: ${reposRes.status}`);
    }

    const repos = await reposRes.json() as GitHubRepo[];
    const publicRepos = repos.length;

    // Count language usage across non-fork repos
    const langCount: Record<string, number> = {};
    for (const repo of repos) {
      if (!repo.fork && repo.language) {
        langCount[repo.language] = (langCount[repo.language] ?? 0) + 1;
      }
    }
    const topLanguages = Object.entries(langCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([lang]) => lang);

    // Count recent events
    let recentActivityCount = 0;
    if (eventsRes.ok) {
      const events = await eventsRes.json() as unknown[];
      recentActivityCount = events.length;
    }

    return {
      username,
      publicRepos,
      topLanguages,
      recentActivityCount,
      fetchedSuccessfully: true,
      errorMessage: null,
    };
  } catch (err) {
    logger.warn({ err, username }, "GitHub fetch failed");
    const message = err instanceof Error ? err.message : "Unknown error";
    return {
      username,
      publicRepos: 0,
      topLanguages: [],
      recentActivityCount: 0,
      fetchedSuccessfully: false,
      errorMessage: `Couldn't fetch GitHub data — ${message}`,
    };
  }
}
