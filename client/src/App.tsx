import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch, useLocation } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { NotificationProvider } from "./components/NotificationProvider";
import Home from "./pages/Home";
import Influenciadores from "./pages/Influenciadores";
import Templates from "./pages/Templates";
import Usuarios from "./pages/Usuarios";
import EmailConfig from "./pages/EmailConfig";
import OutrosEmails from "./pages/OutrosEmails";
import Lixeira from "./pages/Lixeira";
import Login from "./pages/Login";
import { trpc } from "./lib/trpc";
import { useEffect } from "react";

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const [, setLocation] = useLocation();
  const { data: user, isLoading } = trpc.auth.me.useQuery();

  useEffect(() => {
    if (!isLoading && !user) {
      setLocation("/login");
    }
  }, [user, isLoading, setLocation]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return <Component />;
}

function Router() {
  return (
    <Switch>
      <Route path={"/login"} component={Login} />
      <Route path={"/"}>
        <ProtectedRoute component={Home} />
      </Route>
      <Route path={"/influenciadores"}>
        <ProtectedRoute component={Influenciadores} />
      </Route>
      <Route path={"/templates"}>
        <ProtectedRoute component={Templates} />
      </Route>
      <Route path={"/usuarios"}>
        <ProtectedRoute component={Usuarios} />
      </Route>
      <Route path={"/email-config"}>
        <ProtectedRoute component={EmailConfig} />
      </Route>
      <Route path={"/outros-emails"}>
        <ProtectedRoute component={OutrosEmails} />
      </Route>
      <Route path={"/lixeira"}>
        <ProtectedRoute component={Lixeira} />
      </Route>
      <Route path={"/404"} component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light" switchable>
        <TooltipProvider>
          <NotificationProvider>
            <Toaster />
            <Router />
          </NotificationProvider>
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
