import { Switch, Route, Redirect, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AuthProvider, useAuth } from "@/lib/auth-context";
import { LanguageProvider } from "@/lib/language-context";
import { ThemeProvider } from "@/lib/theme-context";
import { AppSidebar } from "@/components/app-sidebar";
import { Header } from "@/components/header";
import { useLanguage } from "@/lib/language-context";
import NotFound from "@/pages/not-found";
import Login from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import POS from "@/pages/pos";
import SalesHistory from "@/pages/sales-history";
import Inventory from "@/pages/inventory";
import Expenses from "@/pages/expenses";
import Investors from "@/pages/investors";
import { Skeleton } from "@/components/ui/skeleton";

function ProtectedRoute({ component: Component, feature }: { component: () => JSX.Element; feature: string }) {
  const { isAuthenticated, isLoading, canAccess } = useAuth();
  const [, setLocation] = useLocation();

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Skeleton className="h-12 w-48" />
      </div>
    );
  }

  if (!isAuthenticated) {
    setLocation("/login");
    return null;
  }

  if (!canAccess(feature)) {
    return <NotFound />;
  }

  return <Component />;
}

function AuthenticatedLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Skeleton className="h-12 w-48" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Redirect to="/login" />;
  }

  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar />
        <div className="flex flex-1 flex-col overflow-hidden">
          {children}
        </div>
      </div>
    </SidebarProvider>
  );
}

function DashboardPage() {
  const { t } = useLanguage();
  return (
    <>
      <Header title={t("dashboard")} />
      <main className="flex-1 overflow-auto p-4">
        <Dashboard />
      </main>
    </>
  );
}

function POSPage() {
  const { t } = useLanguage();
  return (
    <>
      <Header title={t("pos")} />
      <main className="flex-1 overflow-auto">
        <POS />
      </main>
    </>
  );
}

function InventoryPage() {
  const { t } = useLanguage();
  return (
    <>
      <Header title={t("inventory")} />
      <main className="flex-1 overflow-auto p-4">
        <Inventory />
      </main>
    </>
  );
}

function ExpensesPage() {
  const { t } = useLanguage();
  return (
    <>
      <Header title={t("expenses")} />
      <main className="flex-1 overflow-auto p-4">
        <Expenses />
      </main>
    </>
  );
}

function InvestorsPage() {
  const { t } = useLanguage();
  return (
    <>
      <Header title={t("investors")} />
      <main className="flex-1 overflow-auto p-4">
        <Investors />
      </main>
    </>
  );
}

function SalesHistoryPage() {
  const { t } = useLanguage();
  return (
    <>
      <Header title={t("salesHistory")} />
      <main className="flex-1 overflow-auto p-4">
        <SalesHistory />
      </main>
    </>
  );
}

function Router() {
  const { isAuthenticated } = useAuth();

  return (
    <Switch>
      <Route path="/login">
        {isAuthenticated ? <Redirect to="/" /> : <Login />}
      </Route>
      <Route path="/">
        <AuthenticatedLayout>
          <ProtectedRoute component={DashboardPage} feature="dashboard" />
        </AuthenticatedLayout>
      </Route>
      <Route path="/pos">
        <AuthenticatedLayout>
          <ProtectedRoute component={POSPage} feature="pos" />
        </AuthenticatedLayout>
      </Route>
      <Route path="/sales-history">
        <AuthenticatedLayout>
          <ProtectedRoute component={SalesHistoryPage} feature="salesHistory" />
        </AuthenticatedLayout>
      </Route>
      <Route path="/inventory">
        <AuthenticatedLayout>
          <ProtectedRoute component={InventoryPage} feature="inventory" />
        </AuthenticatedLayout>
      </Route>
      <Route path="/expenses">
        <AuthenticatedLayout>
          <ProtectedRoute component={ExpensesPage} feature="expenses" />
        </AuthenticatedLayout>
      </Route>
      <Route path="/investors">
        <AuthenticatedLayout>
          <ProtectedRoute component={InvestorsPage} feature="investors" />
        </AuthenticatedLayout>
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <LanguageProvider>
          <AuthProvider>
            <TooltipProvider>
              <Router />
              <Toaster />
            </TooltipProvider>
          </AuthProvider>
        </LanguageProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
