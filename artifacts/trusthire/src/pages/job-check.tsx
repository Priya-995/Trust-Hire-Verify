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
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Checkbox } from "@/components/ui/checkbox";
import { useScoreJob, getListJobChecksQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { JobCheckReport } from "@/components/job-check-report";
import { ShieldAlert, ChevronDown, Loader2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const formSchema = z.object({
  text: z.string().min(10, "Please provide a valid job description or URL"),
  selfDeclaration: z.object({
    foundingYear: z.string().optional(),
    mcaRegistered: z.boolean().default(false),
    linkedinUrl: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  }).optional(),
});

type FormValues = z.infer<typeof formSchema>;

export default function JobCheck() {
  const [isDeclarationOpen, setIsDeclarationOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const scoreJob = useScoreJob();
  const reportRef = useRef<HTMLDivElement>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      text: "",
      selfDeclaration: {
        foundingYear: "",
        mcaRegistered: false,
        linkedinUrl: "",
      },
    },
  });

  const onSubmit = (values: FormValues) => {
    const payload = {
      text: values.text,
      selfDeclaration: isDeclarationOpen ? {
        mcaRegistered: values.selfDeclaration?.mcaRegistered ?? false,
        foundingYear: values.selfDeclaration?.foundingYear ? parseInt(values.selfDeclaration.foundingYear) : null,
        linkedinUrl: values.selfDeclaration?.linkedinUrl || null,
      } : undefined
    };

    scoreJob.mutate({ data: payload }, {
      onSuccess: () => {
        toast({
          title: "Analysis Complete",
          description: "Job description has been scored successfully.",
        });
        queryClient.invalidateQueries({ queryKey: getListJobChecksQueryKey() });
        setTimeout(() => {
          reportRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 100);
      },
      onError: (error: any) => {
        toast({
          variant: "destructive",
          title: "Analysis Failed",
          description: error.message || "An error occurred while scoring the job.",
        });
      }
    });
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-primary mb-2">Job Verification Engine</h1>
          <p className="text-muted-foreground">Paste a job description or URL to analyze it for scam patterns.</p>
        </div>

        <Card className="bg-card border-card-border">
          <CardContent className="pt-6">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="text"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="sr-only">Job Description or URL</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Paste the full job description or a URL here..." 
                          className="min-h-[200px] resize-y bg-input/50 border-border focus-visible:ring-primary font-mono text-sm"
                          {...field}
                          data-testid="input-job-text"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Collapsible
                  open={isDeclarationOpen}
                  onOpenChange={setIsDeclarationOpen}
                  className="border border-border rounded-lg overflow-hidden"
                >
                  <CollapsibleTrigger asChild>
                    <Button variant="ghost" className="w-full justify-between rounded-none bg-muted/50 hover:bg-muted" data-testid="btn-toggle-declaration">
                      <span>Are you the recruiter? Self-declare your company (Optional)</span>
                      <ChevronDown className={`h-4 w-4 transition-transform ${isDeclarationOpen ? "rotate-180" : ""}`} />
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="p-4 space-y-4 bg-card/50">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="selfDeclaration.foundingYear"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Founding Year</FormLabel>
                            <FormControl>
                              <Input placeholder="e.g. 2020" type="number" {...field} data-testid="input-founding-year" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="selfDeclaration.linkedinUrl"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Company LinkedIn URL</FormLabel>
                            <FormControl>
                              <Input placeholder="https://linkedin.com/company/..." {...field} data-testid="input-linkedin-url" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <FormField
                      control={form.control}
                      name="selfDeclaration.mcaRegistered"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border border-border p-4">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              data-testid="checkbox-mca"
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel>MCA Registered Entity</FormLabel>
                            <CardDescription>
                              The company is registered with the Ministry of Corporate Affairs, India.
                            </CardDescription>
                          </div>
                        </FormItem>
                      )}
                    />
                  </CollapsibleContent>
                </Collapsible>

                <Button 
                  type="submit" 
                  size="lg" 
                  className="w-full font-bold tracking-wide gap-2" 
                  disabled={scoreJob.isPending}
                  data-testid="btn-submit-job-check"
                >
                  {scoreJob.isPending ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      ANALYZING THREAT VECTORS...
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="w-5 h-5" />
                      INITIATE FORENSIC SCAN
                    </>
                  )}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        {scoreJob.isPending && (
          <div className="space-y-8 animate-in fade-in duration-500">
            <Card className="bg-card border-card-border overflow-hidden">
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
          </div>
        )}

        <div ref={reportRef}>
          {scoreJob.isSuccess && scoreJob.data && (
            <JobCheckReport result={scoreJob.data} />
          )}
        </div>
      </div>
    </Layout>
  );
}
