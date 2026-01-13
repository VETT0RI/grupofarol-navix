import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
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

function Router() {
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route path={"/influenciadores"} component={Influenciadores} />
      <Route path={"/templates"} component={Templates} />
      <Route path={"/usuarios"} component={Usuarios} />
      <Route path={"/email-config"} component={EmailConfig} />
      <Route path={"/outros-emails"} component={OutrosEmails} />
      <Route path={"/lixeira"} component={Lixeira} />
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
