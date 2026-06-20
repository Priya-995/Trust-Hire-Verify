import { useState } from "react";
import { Link } from "wouter";
import { useListFitChecks, getListFitChecksQueryKey } from "@workspace/api-client-react";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle2,
  AlertCircle,
  Github,
  ExternalLink,
  Clock,
  Search,
} from "lucide-react";

function MatchBadge({ percent }: { percent: number }) {
  const color =
    percent >= 70
      ? "bg-green-500/10 text-green-500 border-green-500/40"
      : percent >= 40
      ? "bg-amber-500/10 text-amber-500 border-amber-500/40"
      : "bg-red-500/10 text-red-500 border-red-500/40";
  return (
    <span
      className={`inline-flex items-center px-3 py-1 rounded-full font-mono font-bold text-sm border ${color}`}
    >
      {percent}% match
    </span>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function FitCheckCard({
  item,
}: {
  item: {
    id: number;
    slug: string;
    jobTitle: string;
    matchPercent: number;
    coveredSkills: string[];
    gapSkills: string[];
    gapExplanation: string;
    checkedAt: string;
  };
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <Card
      className="bg-card border-border"
      data-testid={`card-fit-check-${item.id}`}
    >
      <CardHeader className="pb-3">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <CardTitle className="font-heading text-lg leading-tight">
              {item.jobTitle}
            </CardTitle>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Clock className="w-3 h-3 flex-shrink-0" />
              <span>Checked {formatDate(item.checkedAt)}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <MatchBadge percent={item.matchPercent} />
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-widest text-green-500 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Skills you cover
            </p>
            {(item.coveredSkills as string[]).length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {(item.coveredSkills as string[]).map((s, i) => (
                  <Badge
                    key={i}
                    variant="secondary"
                    className="text-xs bg-green-500/10 text-green-400 border border-green-500/20"
                  >
                    {s}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground italic">
                No core skills matched
              </p>
            )}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-500 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              Gaps to close
            </p>
            {(item.gapSkills as string[]).length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {(item.gapSkills as string[]).map((s, i) => (
                  <Badge
                    key={i}
                    variant="secondary"
                    className="text-xs bg-amber-500/10 text-amber-400 border border-amber-500/20"
                  >
                    {s}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground italic">
                No major gaps identified
              </p>
            )}
          </div>
        </div>

        {expanded && (
          <div className="bg-muted/40 rounded-md p-3 border border-border animate-in fade-in duration-200">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">
              Why this match %
            </p>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {item.gapExplanation}
            </p>
          </div>
        )}

        <div className="flex items-center gap-3 pt-1">
          <button
            onClick={() => setExpanded((v) => !v)}
            className="text-xs text-muted-foreground hover:text-foreground underline-offset-2 hover:underline transition-colors"
            data-testid={`btn-toggle-explanation-${item.id}`}
          >
            {expanded ? "Hide explanation" : "Why this match %"}
          </button>
          <Link
            href={`/job/${item.slug}`}
            className="inline-flex items-center gap-1 text-xs text-primary hover:underline underline-offset-2 transition-colors ml-auto"
            data-testid={`link-view-job-${item.id}`}
          >
            View job
            <ExternalLink className="w-3 h-3" />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

export default function MyFits() {
  const [inputValue, setInputValue] = useState("");
  const [searchedUsername, setSearchedUsername] = useState("");

  const { data, isLoading, isFetching } = useListFitChecks(
    { githubUsername: searchedUsername },
    {
      query: {
        enabled: !!searchedUsername,
        queryKey: getListFitChecksQueryKey({ githubUsername: searchedUsername }),
      },
    }
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim().replace(/^@/, "");
    if (trimmed) setSearchedUsername(trimmed);
  };

  const loading = isLoading || isFetching;

  return (
    <Layout>
      <div className="max-w-3xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-heading font-bold mb-2">
            My Fit History
          </h1>
          <p className="text-muted-foreground">
            Enter your GitHub username to see every fit check you have run
            against verified job listings.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex gap-3" data-testid="form-my-fits">
          <div className="flex-1 space-y-1">
            <Label htmlFor="github-input" className="flex items-center gap-2 text-sm font-medium">
              <Github className="w-4 h-4" />
              GitHub Username
            </Label>
            <Input
              id="github-input"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="e.g. torvalds"
              className="bg-input/50 border-border focus-visible:ring-primary font-mono"
              data-testid="input-my-fits-username"
            />
          </div>
          <div className="flex items-end">
            <Button
              type="submit"
              disabled={!inputValue.trim()}
              className="gap-2"
              data-testid="btn-my-fits-search"
            >
              <Search className="w-4 h-4" />
              Look up
            </Button>
          </div>
        </form>

        {searchedUsername && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Showing results for{" "}
                <span className="font-mono text-foreground">
                  @{searchedUsername}
                </span>
              </p>
              {!loading && data && (
                <Badge variant="secondary" className="font-mono">
                  {data.length} {data.length === 1 ? "check" : "checks"}
                </Badge>
              )}
            </div>

            {loading && (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <Card key={i} className="bg-card border-border">
                    <CardHeader>
                      <div className="flex justify-between">
                        <div className="space-y-2">
                          <Skeleton className="h-5 w-48" />
                          <Skeleton className="h-3 w-28" />
                        </div>
                        <Skeleton className="h-7 w-24 rounded-full" />
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Skeleton className="h-3 w-20" />
                          <div className="flex gap-2">
                            <Skeleton className="h-5 w-16 rounded-full" />
                            <Skeleton className="h-5 w-20 rounded-full" />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Skeleton className="h-3 w-20" />
                          <div className="flex gap-2">
                            <Skeleton className="h-5 w-14 rounded-full" />
                            <Skeleton className="h-5 w-18 rounded-full" />
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {!loading && data && data.length === 0 && (
              <Card className="bg-card border-border">
                <CardContent className="py-12 text-center">
                  <Github className="w-10 h-10 mx-auto mb-3 text-muted-foreground" />
                  <p className="font-heading font-bold text-lg mb-1">
                    No fit checks found
                  </p>
                  <p className="text-sm text-muted-foreground">
                    No fit checks have been run for{" "}
                    <span className="font-mono">@{searchedUsername}</span> yet.
                    Browse the{" "}
                    <Link
                      href="/verified-jobs"
                      className="text-primary hover:underline underline-offset-2"
                    >
                      Verified Jobs Board
                    </Link>{" "}
                    and use Check My Fit on any listing.
                  </p>
                </CardContent>
              </Card>
            )}

            {!loading && data && data.length > 0 && (
              <div className="space-y-4">
                {data.map((item) => (
                  <FitCheckCard key={item.id} item={item} />
                ))}
              </div>
            )}
          </div>
        )}

        {!searchedUsername && (
          <Card className="bg-card border-border border-dashed">
            <CardContent className="py-12 text-center">
              <Search className="w-10 h-10 mx-auto mb-3 text-muted-foreground" />
              <p className="text-muted-foreground text-sm">
                Enter your GitHub username above to see all the jobs you have
                checked your fit for.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
}
