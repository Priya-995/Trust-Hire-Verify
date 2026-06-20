import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { JobCheckResult, usePublishJob, getListVerifiedJobsQueryKey } from "@workspace/api-client-react";
import { TrustScore, getScoreColorClass } from "./trust-score";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { AlertTriangle, AlertCircle, ShieldAlert, CheckCircle2, Shield, Info, Building, Copy } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

interface JobCheckReportProps {
  result: JobCheckResult;
}

export function JobCheckReport({ result }: JobCheckReportProps) {
  const [isPublishDialogOpen, setIsPublishDialogOpen] = useState(false);
  const [jobTitle, setJobTitle] = useState("");
  const [applyLink, setApplyLink] = useState("");
  const [publishedSlug, setPublishedSlug] = useState<string | null>(null);
  
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const publishJob = usePublishJob();

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobTitle || !applyLink) return;

    publishJob.mutate({
      data: {
        jobCheckId: result.id,
        jobTitle,
        applyLink
      }
    }, {
      onSuccess: (data) => {
        toast({
          title: "Published!",
          description: "Job has been added to the Verified Jobs Board.",
        });
        queryClient.invalidateQueries({ queryKey: getListVerifiedJobsQueryKey() });
        setPublishedSlug(data.slug);
      },
      onError: (err) => {
        toast({
          variant: "destructive",
          title: "Failed to publish",
          description: err.error || "An error occurred while publishing.",
        });
      }
    });
  };

  const copyPublishedLink = () => {
    if (!publishedSlug) return;
    const url = window.location.origin + "/job/" + publishedSlug;
    navigator.clipboard.writeText(url);
    toast({
      title: "Copied!",
      description: "Shareable link copied to clipboard.",
    });
  };

  const getFlagIcon = (severity: string) => {
    switch (severity) {
      case "critical": return <AlertTriangle className="w-5 h-5 text-destructive" />;
      case "high": return <AlertTriangle className="w-5 h-5 text-destructive" />;
      case "medium": return <AlertCircle className="w-5 h-5 text-warning" />;
      case "low": return <Info className="w-5 h-5 text-muted-foreground" />;
      default: return <Info className="w-5 h-5 text-muted-foreground" />;
    }
  };

  const getFlagColor = (severity: string) => {
    switch (severity) {
      case "critical": return "text-destructive";
      case "high": return "text-destructive";
      case "medium": return "text-warning";
      case "low": return "text-muted-foreground";
      default: return "text-muted-foreground";
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {result.autoHighRisk && (
        <Alert variant="destructive" className="bg-destructive/10 border-destructive/50 text-destructive">
          <AlertTriangle className="h-5 w-5" />
          <AlertTitle className="text-lg font-bold font-heading">AUTO HIGH RISK DETECTED</AlertTitle>
          <AlertDescription>
            This listing requests a registration fee, security deposit, or payment for hardware. Legitimate jobs never ask candidates to pay money.
          </AlertDescription>
        </Alert>
      )}

      {result.selfDeclaration && (
        <Alert className="bg-warning/10 border-warning/50 text-warning">
          <Building className="h-5 w-5" />
          <AlertTitle className="text-md font-bold">Self-declared by recruiter — not independently verified</AlertTitle>
          <AlertDescription className="text-sm mt-1">
            <ul className="list-disc list-inside space-y-1">
              {result.selfDeclaration.mcaRegistered && <li>MCA Registered</li>}
              {result.selfDeclaration.foundingYear && <li>Founded in {result.selfDeclaration.foundingYear}</li>}
              {result.selfDeclaration.linkedinUrl && <li>LinkedIn: {result.selfDeclaration.linkedinUrl}</li>}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <Card className="bg-card border-card-border overflow-hidden">
        <div className="md:grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-border">
          <div className="p-8 flex flex-col items-center justify-center text-center space-y-4">
            <h3 className="font-heading text-xl font-bold text-muted-foreground">VERDICT</h3>
            <TrustScore score={result.trustScore} size="xl" />
            <div className={`text-2xl font-bold uppercase tracking-widest ${getScoreColorClass(result.trustScore).split(" ")[0]}`}>
              {result.verdict.replace("_", " ")}
            </div>
            {result.domainChecked && (
              <div className="text-sm text-muted-foreground mt-4">
                Domain checked: <span className="font-mono text-foreground">{result.domainChecked}</span>
                {result.domainAgeDays && <div>Age: {result.domainAgeDays} days</div>}
              </div>
            )}
          </div>
          <div className="p-8 col-span-2 space-y-6">
            <h3 className="font-heading text-xl font-bold mb-4">Forensic Sub-Scores</h3>
            <div className="space-y-4">
              {result.subScores.map((score, i) => (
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
            {result.redFlags.length > 0 ? (
              <ul className="space-y-4">
                {result.redFlags.map((flag, i) => (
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
              {result.explanation}
            </p>
          </CardContent>
        </Card>
      </div>

      {result.trustScore >= 70 && (
        <div className="flex justify-center mt-12 pt-8 border-t border-border">
          {publishedSlug ? (
            <div className="flex flex-col items-center space-y-4">
              <div className="text-success font-medium flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5" />
                Successfully published to Verified Jobs Board
              </div>
              <div className="flex items-center gap-2">
                <Input readOnly value={`${window.location.origin}/job/${publishedSlug}`} className="w-64" />
                <Button variant="outline" onClick={copyPublishedLink}>
                  <Copy className="w-4 h-4 mr-2" />
                  Copy Link
                </Button>
              </div>
            </div>
          ) : (
            <>
              <Button 
                size="lg" 
                className="bg-success text-success-foreground hover:bg-success/90 text-lg py-6 px-8 rounded-full shadow-lg shadow-success/20"
                onClick={() => setIsPublishDialogOpen(true)}
              >
                <CheckCircle2 className="w-6 h-6 mr-3" />
                Publish to Verified Jobs Board
              </Button>

              <Dialog open={isPublishDialogOpen} onOpenChange={setIsPublishDialogOpen}>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Publish Verified Job</DialogTitle>
                    <DialogDescription>
                      This job scored {result.trustScore}/100 and qualifies for the Verified Jobs Board. Provide the details below to make it public.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handlePublish} className="space-y-4 mt-4">
                    <div className="space-y-2">
                      <Label htmlFor="jobTitle">Job Title</Label>
                      <Input 
                        id="jobTitle" 
                        value={jobTitle} 
                        onChange={e => setJobTitle(e.target.value)} 
                        placeholder="e.g. Backend Intern — Bangalore"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="applyLink">Apply Link</Label>
                      <Input 
                        id="applyLink" 
                        type="url"
                        value={applyLink} 
                        onChange={e => setApplyLink(e.target.value)} 
                        placeholder="https://... or mailto:..."
                        required
                      />
                    </div>
                    <DialogFooter className="mt-6">
                      <Button variant="outline" type="button" onClick={() => setIsPublishDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button type="submit" disabled={publishJob.isPending}>
                        {publishJob.isPending ? "Publishing..." : "Publish Job"}
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            </>
          )}
        </div>
      )}
    </div>
  );
}
