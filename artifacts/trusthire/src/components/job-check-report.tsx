import { JobCheckResult } from "@workspace/api-client-react";
import { TrustScore, getScoreColorClass } from "./trust-score";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { AlertTriangle, AlertCircle, ShieldAlert, CheckCircle2, Shield, Info, Building } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";

interface JobCheckReportProps {
  result: JobCheckResult;
}

export function JobCheckReport({ result }: JobCheckReportProps) {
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
    </div>
  );
}
