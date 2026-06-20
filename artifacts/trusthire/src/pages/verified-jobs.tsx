import { useListVerifiedJobs } from "@workspace/api-client-react";
import { TrustScore } from "@/components/trust-score";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Info } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export default function VerifiedJobs() {
  const { data: jobs, isLoading } = useListVerifiedJobs();

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center gap-3 bg-muted/50 text-muted-foreground p-4 rounded-lg border border-border">
        <Info className="w-5 h-5 flex-shrink-0" />
        <p className="text-sm">
          All jobs below scored 70/100 or above on TrustHire's verification engine — see full breakdown on any listing.
        </p>
      </div>

      <div>
        <h1 className="text-3xl font-heading font-bold mb-6">Verified Jobs Board</h1>

        {isLoading ? (
          <div className="grid md:grid-cols-2 gap-6">
            {[...Array(4)].map((_, i) => (
              <Card key={i} className="bg-card border-card-border">
                <CardHeader className="gap-4 flex-row items-center">
                  <Skeleton className="w-16 h-16 rounded-full" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-4 w-1/4" />
                  </div>
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-4 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : jobs && jobs.length > 0 ? (
          <div className="grid md:grid-cols-2 gap-6">
            {jobs.map((job) => (
              <Card key={job.slug} className="bg-card border-card-border hover:border-primary/50 transition-colors" data-testid={`card-verified-job-${job.slug}`}>
                <CardHeader className="flex flex-row items-start gap-4 space-y-0">
                  <TrustScore score={job.trustScore} size="md" />
                  <div className="flex-1 space-y-1">
                    <CardTitle className="font-heading text-xl leading-tight">
                      {job.jobTitle}
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Published {formatDistanceToNow(new Date(job.publishedAt), { addSuffix: true })}
                    </CardDescription>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {job.explanationExcerpt}
                  </p>
                  <div>
                    <Link
                      href={`/job/${job.slug}`}
                      className="text-sm font-medium text-primary hover:underline inline-flex items-center gap-1"
                    >
                      View Details &rarr;
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 px-4 border border-dashed border-border rounded-lg bg-card">
            <h3 className="text-lg font-heading font-bold text-muted-foreground mb-2">No verified jobs yet.</h3>
            <p className="text-sm text-muted-foreground">Job listings with a Trust Score of 70+ can be published here.</p>
          </div>
        )}
      </div>
    </div>
  );
}
