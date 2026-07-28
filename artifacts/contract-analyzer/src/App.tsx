import React, { useEffect } from "react";
import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useGetMe } from "@workspace/api-client-react";
import { Loader2 } from "lucide-react";

// Blind mode
import { BlindModeProvider } from "@/contexts/BlindModeContext";
import BlindModePanel from "@/components/BlindModePanel";

// Components
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import Analyze from "./pages/Analyze";
import Contracts from "./pages/Contracts";
import ContractDetail from "./pages/ContractDetail";
import Regulations from "./pages/Regulations";
import Profile from "./pages/Profile";
import Controller from "./pages/Controller";
import NotFound from "./pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoute({ component: Component, noLayout, ...rest }: any) {
  const [location, setLocation] = useLocation();
  const { data: user, isLoading, isError } = useGetMe();

  useEffect(() => {
    if (!isLoading && (isError || !user)) {
      setLocation("/");
    }
  }, [isLoading, isError, user, setLocation]);

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden="true" />
          <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
            جاري التحقق من الجلسة...
          </p>
        </div>
      </div>
    );
  }

  if (isError || !user) {
    return null;
  }

  if (noLayout) {
    return <Component {...rest} />;
  }

  return (
    <Layout>
      <Component {...rest} />
    </Layout>
  );
}

function AppRouter() {
  return (
    <Switch>
      <Route path="/" component={Login} />
      <Route path="/signup" component={Signup} />
      <Route path="/dashboard">{() => <ProtectedRoute component={Dashboard} />}</Route>
      <Route path="/analyze">{() => <ProtectedRoute component={Analyze} />}</Route>
      <Route path="/contracts">{() => <ProtectedRoute component={Contracts} />}</Route>
      <Route path="/contracts/:id">{(params) => <ProtectedRoute component={ContractDetail} id={params.id} />}</Route>
      <Route path="/regulations">{() => <ProtectedRoute component={Regulations} />}</Route>
      <Route path="/profile">{() => <ProtectedRoute component={Profile} />}</Route>
      <Route path="/controller">{() => <ProtectedRoute component={Controller} noLayout />}</Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  useEffect(() => {
    document.documentElement.classList.remove("dark");
    document.documentElement.setAttribute("dir", "rtl");
    document.documentElement.setAttribute("lang", "ar");
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <BlindModeProvider>
            {/* Skip to main content for keyboard users */}
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:right-2 focus:z-[100] focus:bg-primary focus:text-white focus:px-4 focus:py-2 focus:rounded-lg focus:font-semibold"
            >
              انتقل إلى المحتوى الرئيسي
            </a>
            <AppRouter />
            <BlindModePanel />
          </BlindModeProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
