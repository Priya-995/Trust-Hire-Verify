import { useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useScoreCandidate, getListCandidateChecksQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { CandidateCheckReport } from "@/components/candidate-check-report";
import { UserCheck, Loader2, Github } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

const formSchema = z.object({
  githubUsername: z.string().min(1, "GitHub username is required"),
  resumeText: z.string().min(10, "Please paste resume text"),
});

type FormValues = z.infer<typeof formSchema>;

export default function CandidateCheck() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const scoreCandidate = useScoreCandidate();
  const reportRef = useRef<HTMLDivElement>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      githubUsername: "",
      resumeText: "",
    },
  });

  const onSubmit = (values: FormValues) => {
    scoreCandidate.mutate({ data: values }, {
      onSuccess: () => {
        toast({
          title: "Analysis Complete",
          description: "Candidate profile has been verified successfully.",
        });
        queryClient.invalidateQueries({ queryKey: getListCandidateChecksQueryKey() });
        setTimeout(() => {
          reportRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 100);
      },
      onError: (error: any) => {
        toast({
          variant: "destructive",
          title: "Analysis Failed",
          description: error.message || "An error occurred while analyzing the candidate.",
        });
      }
    });
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-3xl font-bold text-primary">Candidate Verification</h1>
            <Badge variant="secondary" className="bg-secondary/50 text-secondary-foreground uppercase tracking-widest border border-border">Phase 2 Preview</Badge>
          </div>
          <p className="text-muted-foreground">Cross-reference resume claims against live GitHub activity data.</p>
        </div>

        <Card className="bg-card border-card-border">
          <CardContent className="pt-6">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="githubUsername"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2">
                        <Github className="w-4 h-4" />
                        GitHub Username
                      </FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="e.g. octocat" 
                          className="bg-input/50 border-border focus-visible:ring-primary font-mono"
                          {...field}
                          data-testid="input-github-username"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="resumeText"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Resume Text</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Paste candidate's resume text or technical skills here..." 
                          className="min-h-[200px] resize-y bg-input/50 border-border focus-visible:ring-primary font-mono text-sm"
                          {...field}
                          data-testid="input-resume-text"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button 
                  type="submit" 
                  size="lg" 
                  className="w-full font-bold tracking-wide gap-2 bg-secondary text-secondary-foreground hover:bg-secondary/80 border border-border" 
                  disabled={scoreCandidate.isPending}
                  data-testid="btn-submit-candidate-check"
                >
                  {scoreCandidate.isPending ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      FETCHING REPOSITORIES & CORRELATING DATA...
                    </>
                  ) : (
                    <>
                      <UserCheck className="w-5 h-5" />
                      RUN CONSISTENCY CHECK
                    </>
                  )}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        {scoreCandidate.isPending && (
          <div className="space-y-8 animate-in fade-in duration-500">
            <Card className="bg-card border-card-border overflow-hidden">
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
          </div>
        )}

        <div ref={reportRef}>
          {scoreCandidate.isSuccess && scoreCandidate.data && (
            <CandidateCheckReport result={scoreCandidate.data} />
          )}
        </div>
      </div>
    </Layout>
  );
}
