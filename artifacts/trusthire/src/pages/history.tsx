import { Layout } from "@/components/layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useListJobChecks, useListCandidateChecks } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { TrustScore } from "@/components/trust-score";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ShieldAlert, UserCheck, AlertTriangle } from "lucide-react";

export default function History() {
  const { data: jobChecks, isLoading: isLoadingJobs } = useListJobChecks();
  const { data: candidateChecks, isLoading: isLoadingCandidates } = useListCandidateChecks();

  return (
    <Layout>
      <div className="max-w-5xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-primary mb-2">Audit History</h1>
          <p className="text-muted-foreground">Review past forensic scans and trust scores.</p>
        </div>

        <Tabs defaultValue="jobs" className="w-full">
          <TabsList className="grid w-full grid-cols-2 max-w-[400px] mb-8 bg-muted/50 border-border">
            <TabsTrigger value="jobs" className="data-[state=active]:bg-card data-[state=active]:text-foreground flex gap-2">
              <ShieldAlert className="w-4 h-4" /> Job Scans
            </TabsTrigger>
            <TabsTrigger value="candidates" className="data-[state=active]:bg-card data-[state=active]:text-foreground flex gap-2">
              <UserCheck className="w-4 h-4" /> Candidate Checks
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="jobs" className="space-y-4">
            {isLoadingJobs ? (
              Array.from({ length: 4 }).map((_, i) => (
                <Card key={i} className="bg-card border-card-border h-24 flex items-center px-6">
                  <Skeleton className="w-12 h-12 rounded-full mr-6" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-5 w-1/3" />
                    <Skeleton className="h-4 w-1/4" />
                  </div>
                </Card>
              ))
            ) : jobChecks && jobChecks.length > 0 ? (
              jobChecks.map(check => (
                <Card key={check.id} className="bg-card border-card-border hover:border-border transition-colors group">
                  <CardContent className="p-0">
                    <div className="flex items-center p-4 sm:p-6 gap-6">
                      <TrustScore score={check.trustScore} size="sm" className="shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3">
                          <h3 className="font-medium truncate text-foreground text-lg">
                            {check.domainChecked || "Direct Text Scan"}
                          </h3>
                          {check.autoHighRisk && (
                            <span className="inline-flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-destructive/10 text-destructive border border-destructive/20">
                              <AlertTriangle className="w-3 h-3" /> Auto Risk
                            </span>
                          )}
                        </div>
                        <div className="text-sm text-muted-foreground flex gap-4 mt-1">
                          <span className="font-mono">#{check.id}</span>
                          <span>{new Date(check.submittedAt).toLocaleString()}</span>
                        </div>
                      </div>
                      <Link href={`/job-checks/${check.id}`}>
                        <Button variant="secondary" className="opacity-0 group-hover:opacity-100 transition-opacity bg-secondary text-secondary-foreground" data-testid={`btn-view-job-${check.id}`}>
                          View Report
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="text-center py-12 text-muted-foreground border border-dashed border-border rounded-lg bg-card/30">
                No job scans in your history.
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="candidates" className="space-y-4">
            {isLoadingCandidates ? (
               Array.from({ length: 4 }).map((_, i) => (
                <Card key={i} className="bg-card border-card-border h-24 flex items-center px-6">
                  <Skeleton className="w-12 h-12 rounded-full mr-6" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-5 w-1/3" />
                    <Skeleton className="h-4 w-1/4" />
                  </div>
                </Card>
              ))
            ) : candidateChecks && candidateChecks.length > 0 ? (
              candidateChecks.map(check => (
                <Card key={check.id} className="bg-card border-card-border hover:border-border transition-colors group">
                  <CardContent className="p-0">
                    <div className="flex items-center p-4 sm:p-6 gap-6">
                      <TrustScore score={check.consistencyScore} size="sm" className="shrink-0" />
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium truncate text-foreground text-lg font-mono">
                          @{check.githubUsername}
                        </h3>
                        <div className="text-sm text-muted-foreground flex gap-4 mt-1">
                          <span className="font-mono">#{check.id}</span>
                          <span>{new Date(check.submittedAt).toLocaleString()}</span>
                        </div>
                      </div>
                      <Link href={`/candidate-checks/${check.id}`}>
                        <Button variant="secondary" className="opacity-0 group-hover:opacity-100 transition-opacity bg-secondary text-secondary-foreground" data-testid={`btn-view-candidate-${check.id}`}>
                          View Report
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="text-center py-12 text-muted-foreground border border-dashed border-border rounded-lg bg-card/30">
                No candidate checks in your history.
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
