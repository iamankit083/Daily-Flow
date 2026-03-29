import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/layout";

// Pages
import Auth from "@/pages/auth";
import Dashboard from "@/pages/dashboard";
import Habits from "@/pages/habits";
import Analytics from "@/pages/analytics";
import Coach from "@/pages/coach";
import NotFound from "@/pages/not-found";

// Global Fetch Interceptor to inject the Auth Token into all generated Orval hooks automatically
const originalFetch = window.fetch;
window.fetch = async (...args) => {
  const [resource, config] = args;
  const token = localStorage.getItem('dailyflow_token');
  
  if (token) {
    const newConfig = config || {};
    newConfig.headers = {
      ...newConfig.headers,
      'Authorization': `Bearer ${token}`
    };
    return originalFetch(resource, newConfig);
  }
  return originalFetch(resource, config);
};

// Tanstack Query config
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  // We handle auth redirection inside the layout / use-auth. 
  // If not authenticated, we just render Auth.
  const token = localStorage.getItem('dailyflow_token');
  if (!token) return <Auth />;
  return <Component />;
}

function Router() {
  return (
    <Switch>
      <Route path="/auth" component={Auth} />
      <Route path="/">
        <Layout><ProtectedRoute component={Dashboard} /></Layout>
      </Route>
      <Route path="/habits">
        <Layout><ProtectedRoute component={Habits} /></Layout>
      </Route>
      <Route path="/analytics">
        <Layout><ProtectedRoute component={Analytics} /></Layout>
      </Route>
      <Route path="/coach">
        <Layout><ProtectedRoute component={Coach} /></Layout>
      </Route>
      <Route>
        <Layout><NotFound /></Layout>
      </Route>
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
