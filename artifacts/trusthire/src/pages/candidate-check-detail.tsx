import { useRoute } from "wouter";
import { Layout } from "@/components/layout";
import { useGetCandidateCheck, getGetCandidateCheckQueryKey } from "@workspace/api-client-react";
import { CandidateCheckReport } from "@/components/candidate-check-report";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function CandidateCheckDetail() {
  const [, params] = useRoute("/candidate-checks/:id");
  const id = params?.id ? parseInt(params.id) : 0;

  const { data, isLoading, isError } = useGetCandidateCheck(id, {
    query: {
      enabled: !!id,
      queryKey: getGetCandidateCheckQueryKey(id),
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
            <h1 className="text-3xl font-bold text-primary">Candidate Check Report</h1>
            <p className="text-muted-foreground font-mono text-sm mt-1">ID: #{id} {data && `| ${new Date(data.submittedAt).toLocaleString()}`}</p>
          </div>
        </div>

        {isLoading && (
          <Card className="bg-card border-card-border overflow-hidden animate-pulse">
            <div className="md:grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-border">
              <div className="p-8 flex flex-col items-center justify-center space-y-4">
                <Skeleton className="w-32 h-32 rounded-full" />
                <Skeleton className="h-8 w-32" />
              </div>
              <div className="p-8 col-span-2 grid grid-cols-2 gap-6">
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-20 w-full col-span-2" />
              </div>
            </div>
          </Card>
        )}

        {isError && (
          <div className="flex flex-col items-center justify-center p-12 border border-dashed border-border rounded-lg text-destructive">
            <AlertCircle className="w-10 h-10 mb-4" />
            <h3 className="text-xl font-bold">Report not found</h3>
            <p className="text-muted-foreground mt-2">This candidate scan could not be retrieved.</p>
          </div>
        )}

        {data && <CandidateCheckReport result={data} />}
      </div>
    </Layout>
  );
}
