import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ShieldAlert, UserCheck, ArrowRight, Activity } from "lucide-react";
import { Link } from "wouter";
import { useListJobChecks } from "@workspace/api-client-react";
import { TrustScore } from "@/components/trust-score";
import { Skeleton } from "@/components/ui/skeleton";

export default function Home() {
  const { data: recentChecks, isLoading } = useListJobChecks({ limit: 3 });

  return (
    <Layout>
      <div className="max-w-5xl mx-auto space-y-12">
        <section className="text-center space-y-6 py-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-destructive/10 text-destructive border border-destructive/20 text-sm font-medium mb-4">
            <Activity className="w-4 h-4" />
            Active Threat Detection
          </div>
          <h1 className="text-5xl md:text-7xl font-bold tracking-tighter text-primary">
            Trust Nothing.<br />Verify Everything.
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Forensic intelligence for job seekers. We analyze job descriptions and candidate profiles for scam patterns, consistency, and hidden risks.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4 pt-8">
            <Link href="/job-check">
              <Button size="lg" className="w-full sm:w-auto gap-2 bg-primary text-primary-foreground hover:bg-primary/90" data-testid="btn-home-job-check">
                <ShieldAlert className="w-5 h-5" />
                Audit a Job Listing
              </Button>
            </Link>
            <Link href="/candidate-check">
              <Button size="lg" variant="outline" className="w-full sm:w-auto gap-2 border-border hover:bg-card" data-testid="btn-home-candidate-check">
                <UserCheck className="w-5 h-5" />
                Verify a Candidate
              </Button>
            </Link>
          </div>
        </section>

        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold tracking-tight">Recent Threat Scans</h2>
            <Link href="/history" className="text-sm text-muted-foreground hover:text-primary flex items-center gap-1" data-testid="link-view-all-history">
              View all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {isLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <Card key={i} className="bg-card border-card-border">
                  <CardHeader className="space-y-2">
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-3 w-1/3" />
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-12 w-12 rounded-full" />
                  </CardContent>
                </Card>
              ))
            ) : recentChecks?.length ? (
              recentChecks.map((check) => (
                <Card key={check.id} className="bg-card border-card-border hover:border-border transition-colors">
                  <CardContent className="p-6">
                    <div className="flex justify-between items-start">
                      <div className="space-y-2">
                        <div className="text-sm text-muted-foreground">
                          {new Date(check.submittedAt).toLocaleDateString()}
                        </div>
                        <div className="font-medium truncate max-w-[150px]" title={check.domainChecked || "Unknown Domain"}>
                          {check.domainChecked || "Direct Text Scan"}
                        </div>
                        <Link href={`/job-checks/${check.id}`}>
                          <Button variant="link" className="px-0 h-auto text-sm text-primary" data-testid={`btn-view-scan-${check.id}`}>
                            View Report
                          </Button>
                        </Link>
                      </div>
                      <TrustScore score={check.trustScore} size="sm" />
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="col-span-3 text-center py-12 text-muted-foreground border border-dashed border-border rounded-lg">
                No recent scans found. Start by auditing a job listing.
              </div>
            )}
          </div>
        </section>
      </div>
    </Layout>
  );
}
