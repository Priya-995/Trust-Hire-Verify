import { CandidateCheckResult } from "@workspace/api-client-react";
import { TrustScore, getScoreColorClass } from "./trust-score";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, CheckCircle2, Github, Code, GitCommit, Search, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface CandidateCheckReportProps {
  result: CandidateCheckResult;
}

export function CandidateCheckReport({ result }: CandidateCheckReportProps) {
  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <Card className="bg-card border-card-border overflow-hidden">
        <div className="md:grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-border">
          <div className="p-8 flex flex-col items-center justify-center text-center space-y-4">
            <h3 className="font-heading text-xl font-bold text-muted-foreground">CONSISTENCY SCORE</h3>
            <TrustScore score={result.consistencyScore} size="xl" />
            <div className={`text-xl font-bold uppercase tracking-widest ${getScoreColorClass(result.consistencyScore).split(" ")[0]}`}>
              {result.consistencyScore >= 70 ? "Consistent" : result.consistencyScore >= 40 ? "Needs Review" : "Major Discrepancies"}
            </div>
            <div className="text-sm text-muted-foreground mt-4 flex items-center gap-2">
              <Github className="w-4 h-4" />
              <span className="font-mono text-foreground">{result.githubStats.username}</span>
            </div>
          </div>
          
          <div className="p-8 col-span-2 space-y-6">
            <h3 className="font-heading text-xl font-bold mb-4 flex items-center gap-2">
              <Github className="w-5 h-5" />
              Live from GitHub API
            </h3>
            
            {result.githubStats.fetchedSuccessfully ? (
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <div className="text-sm text-muted-foreground flex items-center gap-2">
                    <Search className="w-4 h-4" />
                    Public Repositories
                  </div>
                  <div className="text-3xl font-mono text-foreground">{result.githubStats.publicRepos}</div>
                </div>
                <div className="space-y-2">
                  <div className="text-sm text-muted-foreground flex items-center gap-2">
                    <GitCommit className="w-4 h-4" />
                    Recent Activity (90 days)
                  </div>
                  <div className="text-3xl font-mono text-foreground">{result.githubStats.recentActivityCount}</div>
                </div>
                <div className="col-span-2 space-y-3">
                  <div className="text-sm text-muted-foreground flex items-center gap-2">
                    <Code className="w-4 h-4" />
                    Top Languages
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {result.githubStats.topLanguages.length > 0 ? (
                      result.githubStats.topLanguages.map((lang, i) => (
                        <Badge key={i} variant="secondary" className="bg-secondary text-secondary-foreground">
                          {lang}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-sm text-muted-foreground italic">No languages detected</span>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3 text-destructive bg-destructive/10 p-4 rounded-lg border border-destructive/20">
                <AlertTriangle className="w-6 h-6" />
                <div>
                  <div className="font-medium">Could not fetch GitHub data</div>
                  <div className="text-sm opacity-90">{result.githubStats.errorMessage || "Unknown error"}</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </Card>

      <Card className="bg-card border-card-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-primary">
            <Search className="w-5 h-5" />
            Resume vs GitHub Discrepancies
          </CardTitle>
        </CardHeader>
        <CardContent>
          {result.flags.length > 0 ? (
            <div className="space-y-6">
              {result.flags.map((flag, i) => (
                <div key={i} className="flex gap-4 items-start border-b border-border pb-4 last:border-0 last:pb-0">
                  <AlertCircle className="w-5 h-5 text-warning shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h4 className="font-medium text-foreground">{flag.label}</h4>
                    <p className="text-sm text-muted-foreground leading-relaxed">{flag.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-success">
              <CheckCircle2 className="w-5 h-5" />
              <span>No major discrepancies found between resume and GitHub profile.</span>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
