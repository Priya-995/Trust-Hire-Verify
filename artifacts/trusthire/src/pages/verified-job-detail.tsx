import { useParams } from "wouter";
import { useState } from "react";
import { 
  useGetVerifiedJob, 
  getGetVerifiedJobQueryKey, 
  useCheckFit 
} from "@workspace/api-client-react";
import { TrustScore, getScoreColorClass } from "@/components/trust-score";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { AlertTriangle, AlertCircle, ShieldAlert, CheckCircle2, Shield, Info, ExternalLink, Copy } from "lucide-react";

export default function VerifiedJobDetail() {
  const params = useParams();
  const slug = params.slug || "";
  const { toast } = useToast();

  const { data: job, isLoading, error } = useGetVerifiedJob(slug, {
    query: {
      enabled: !!slug,
      queryKey: getGetVerifiedJobQueryKey(slug),
    }
  });

  const checkFit = useCheckFit();

  const [githubUsername, setGithubUsername] = useState("");
  const [resumeText, setResumeText] = useState("");

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    toast({
      title: "Copied!",
      description: "Link copied to clipboard.",
    });
  };

  const handleCheckFit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!githubUsername || !resumeText) return;

    checkFit.mutate(
      { slug, data: { githubUsername, resumeText } },
      {
        onError: (err) => {
          toast({
            variant: "destructive",
            title: "Check Failed",
            description: err.error || "Failed to check fit",
          });
        }
      }
    );
  };

  const getFlagIcon = (severity: string) => {
    switch (severity) {
      case "critical": return <AlertTriangle className="w-5 h-5 text-destructive" />;
      case "high": return <AlertTriangle className="w-5 h-5 text-destructive" />;
      case "medium": return <AlertCircle className="w-5 h-5 text-warning" />;
      default: return <Info className="w-5 h-5 text-muted-foreground" />;
    }
  };

  const getFlagColor = (severity: string) => {
    switch (severity) {
      case "critical": return "text-destructive";
      case "high": return "text-destructive";
      case "medium": return "text-warning";
      default: return "text-muted-foreground";
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-12 w-3/4" />
        <div className="flex gap-4">
          <Skeleton className="h-10 w-32" />
          <Skeleton className="h-10 w-32" />
        </div>
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="text-center py-16 text-destructive">
        <AlertTriangle className="w-12 h-12 mx-auto mb-4" />
        <h2 className="text-xl font-heading font-bold">Job not found</h2>
        <p className="text-muted-foreground">The requested job could not be loaded.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="space-y-6">
        <h1 className="text-3xl md:text-5xl font-heading font-bold leading-tight">
          {job.jobTitle}
        </h1>
        
        <div className="flex flex-wrap gap-4">
          <Button asChild size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90">
            <a href={job.applyLink} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="w-5 h-5 mr-2" />
              Apply Now
            </a>
          </Button>
          <Button variant="outline" size="lg" onClick={handleCopyLink}>
            <Copy className="w-5 h-5 mr-2" />
            Copy Link
          </Button>
        </div>
      </div>

      <Card className="bg-card border-card-border overflow-hidden">
        <div className="md:grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-border">
          <div className="p-8 flex flex-col items-center justify-center text-center space-y-4">
            <h3 className="font-heading text-xl font-bold text-muted-foreground">VERDICT</h3>
            <TrustScore score={job.trustScore} size="xl" />
            <div className={`text-2xl font-bold uppercase tracking-widest ${getScoreColorClass(job.trustScore).split(" ")[0]}`}>
              TRUSTED
            </div>
          </div>
          <div className="p-8 col-span-2 space-y-6">
            <h3 className="font-heading text-xl font-bold mb-4">Forensic Sub-Scores</h3>
            <div className="space-y-4">
              {job.subScores.map((score, i) => (
                <div key={i} className="space-y-2">
                  <div className="flex justify-between items-center text-sm">
                    <span className="font-medium">{score.name}</span>
                    <span className="font-mono">{score.score}/{score.maxScore}</span>
                  </div>
                  <Progress 
                    value={(score.score / score.maxScore) * 100} 
                    className="h-2 bg-muted"
                  />
                  <p className="text-xs text-muted-foreground">{score.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>

      <div className="grid md:grid-cols-2 gap-8">
        <Card className="bg-card border-card-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <ShieldAlert className="w-5 h-5" />
              Red Flags Detected
            </CardTitle>
          </CardHeader>
          <CardContent>
            {job.redFlags.length > 0 ? (
              <ul className="space-y-4">
                {job.redFlags.map((flag, i) => (
                  <li key={i} className="flex gap-3 items-start">
                    {getFlagIcon(flag.severity)}
                    <span className={getFlagColor(flag.severity)}>{flag.label}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="flex items-center gap-2 text-success">
                <CheckCircle2 className="w-5 h-5" />
                <span>No major red flags detected.</span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card border-card-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-primary">
              <Shield className="w-5 h-5" />
              Why this score?
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground leading-relaxed">
              {job.explanation}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-card border-card-border mt-12">
        <CardHeader>
          <CardTitle>Check My Fit</CardTitle>
          <CardDescription>
            Enter your GitHub username and resume to see how well you match this role.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCheckFit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="github">GitHub Username</Label>
              <Input 
                id="github" 
                value={githubUsername} 
                onChange={e => setGithubUsername(e.target.value)} 
                placeholder="torvalds"
                data-testid="input-fit-github"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="resume">Resume / Skills Summary</Label>
              <Textarea 
                id="resume" 
                value={resumeText} 
                onChange={e => setResumeText(e.target.value)}
                placeholder="Paste your resume text or list of core skills here..."
                className="min-h-[150px]"
                data-testid="input-fit-resume"
                required
              />
            </div>
            <Button 
              type="submit" 
              className="w-full md:w-auto" 
              disabled={checkFit.isPending}
              data-testid="btn-check-fit"
            >
              {checkFit.isPending ? "Checking..." : "Analyze Fit"}
            </Button>
          </form>

          {checkFit.data && (
            <div className="mt-8 pt-8 border-t border-border animate-in fade-in duration-300 space-y-6">
              <div className="flex items-center gap-4">
                <h4 className="text-lg font-heading font-bold">Match Score:</h4>
                <div className={`px-4 py-1 rounded-full font-bold font-mono ${
                  checkFit.data.matchPercent >= 70 ? "bg-green-500/10 text-green-500 border border-green-500" :
                  checkFit.data.matchPercent >= 40 ? "bg-amber-500/10 text-amber-500 border border-amber-500" :
                  "bg-red-500/10 text-red-500 border border-red-500"
                }`}>
                  {checkFit.data.matchPercent}%
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <h5 className="font-bold text-success flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" /> Skills you cover
                  </h5>
                  {checkFit.data.coveredSkills.length > 0 ? (
                    <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                      {checkFit.data.coveredSkills.map((s, i) => <li key={i}>{s}</li>)}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground italic">No core skills matched.</p>
                  )}
                </div>
                <div className="space-y-3">
                  <h5 className="font-bold text-warning flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" /> Gaps to close
                  </h5>
                  {checkFit.data.gapSkills.length > 0 ? (
                    <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                      {checkFit.data.gapSkills.map((s, i) => <li key={i}>{s}</li>)}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground italic">No major gaps identified.</p>
                  )}
                </div>
              </div>

              <div className="bg-muted/50 p-4 rounded-lg">
                <p className="text-sm leading-relaxed">{checkFit.data.gapExplanation}</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

    </div>
  );
}
