import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

import Home from "@/pages/home";
import JobCheck from "@/pages/job-check";
import JobCheckDetail from "@/pages/job-check-detail";
import CandidateCheck from "@/pages/candidate-check";
import CandidateCheckDetail from "@/pages/candidate-check-detail";
import History from "@/pages/history";
import VerifiedJobs from "@/pages/verified-jobs";
import VerifiedJobDetail from "@/pages/verified-job-detail";
import MyFits from "@/pages/my-fits";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/job-check" component={JobCheck} />
      <Route path="/job-checks/:id" component={JobCheckDetail} />
      <Route path="/candidate-check" component={CandidateCheck} />
      <Route path="/candidate-checks/:id" component={CandidateCheckDetail} />
      <Route path="/history" component={History} />
      <Route path="/verified-jobs" component={VerifiedJobs} />
      <Route path="/job/:slug" component={VerifiedJobDetail} />
      <Route path="/my-fits" component={MyFits} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
