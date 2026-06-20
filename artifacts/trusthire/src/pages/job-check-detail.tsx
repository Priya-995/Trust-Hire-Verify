import { useRoute } from "wouter";
import { Layout } from "@/components/layout";
import { useGetJobCheck, getGetJobCheckQueryKey } from "@workspace/api-client-react";
import { JobCheckReport } from "@/components/job-check-report";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function JobCheckDetail() {
  const [, params] = useRoute("/job-checks/:id");
  const id = params?.id ? parseInt(params.id) : 0;

  const { data, isLoading, isError } = useGetJobCheck(id, {
    query: {
      enabled: !!id,
      queryKey: getGetJobCheckQueryKey(id),
    }
  });

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex items-center gap-4">
          <Link href="/history">
            <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-primary">Job Scan Report</h1>
            <p className="text-muted-foreground font-mono text-sm mt-1">ID: #{id} {data && `| ${new Date(data.submittedAt).toLocaleString()}`}</p>
          </div>
        </div>

        {isLoading && (
          <Card className="bg-card border-card-border overflow-hidden animate-pulse">
            <div className="md:grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-border">
              <div className="p-8 flex flex-col items-center justify-center space-y-4">
                <Skeleton className="w-32 h-32 rounded-full" />
                <Skeleton className="h-8 w-24" />
              </div>
              <div className="p-8 col-span-2 space-y-6">
                <Skeleton className="h-8 w-48" />
                <div className="space-y-4">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="space-y-2">
                      <div className="flex justify-between">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-4 w-12" />
                      </div>
                      <Skeleton className="h-2 w-full" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Card>
        )}

        {isError && (
          <div className="flex flex-col items-center justify-center p-12 border border-dashed border-border rounded-lg text-destructive">
            <AlertCircle className="w-10 h-10 mb-4" />
            <h3 className="text-xl font-bold">Report not found</h3>
            <p className="text-muted-foreground mt-2">This job scan could not be retrieved.</p>
          </div>
        )}

        {data && <JobCheckReport result={data} />}
      </div>
    </Layout>
  );
}
