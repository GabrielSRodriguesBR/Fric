import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import { useAuth } from "./hooks/useAuth";
import { Button, Feedback, Loading, PageHeader } from "./components/ui";
import { AppLayout } from "./layouts/AppLayout";
import { AuthPage } from "./pages/Auth";
import { Home } from "./pages/Home";
import { Onboarding, ProfilePage } from "./pages/Profile";
import { GoalEditor, Goals } from "./pages/Goals";
import {
  DecisionPage,
  History,
  NewAnalysis,
  PurchaseDetails,
  PurchaseSuccess,
} from "./pages/Purchases";
import { Settings } from "./pages/Settings";
function Guard({ profileRequired = true }: { profileRequired?: boolean }) {
  const { auth, profile, loading, error, reload, signOut } = useAuth();
  if (!auth) return <Navigate to="/login" replace />;
  if (loading)
    return (
      <div className="app-shell">
        <Loading />
      </div>
    );
  if (error)
    return (
      <div className="app-shell">
        <Feedback>{error}</Feedback>
        <Button onClick={reload}>Tentar novamente</Button>
        <Button variant="ghost" onClick={signOut}>
          Sair da conta
        </Button>
      </div>
    );
  if (profileRequired && !profile)
    return <Navigate to="/onboarding/1" replace />;
  return <Outlet />;
}
export function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage key="login" />} />
      <Route path="/register" element={<AuthPage key="register" register />} />
      <Route element={<Guard profileRequired={false} />}>
        <Route element={<AppLayout navigation={false} />}>
          <Route path="/onboarding/:step" element={<Onboarding />} />
        </Route>
      </Route>
      <Route element={<Guard />}>
        <Route element={<AppLayout />}>
          <Route index element={<Home />} />
          <Route path="/analyze" element={<NewAnalysis />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/goals" element={<Goals />} />
          <Route path="/goals/new" element={<GoalEditor />} />
          <Route path="/goals/:id/edit" element={<GoalEditor />} />
          <Route path="/history" element={<History />} />
          <Route path="/purchases/:id" element={<PurchaseDetails />} />
          <Route
            path="/purchases/:id/result"
            element={<PurchaseDetails result />}
          />
          <Route
            path="/purchases/:id/decision"
            element={<DecisionPage key="decision" />}
          />
          <Route
            path="/purchases/:id/wait"
            element={<DecisionPage key="cooldown" action="cooldown" />}
          />
          <Route
            path="/purchases/:id/buy"
            element={<DecisionPage key="purchase" action="purchase" />}
          />
          <Route
            path="/purchases/:id/cancel"
            element={<DecisionPage key="cancel" action="cancel" />}
          />
          <Route
            path="/purchases/:id/cooldown"
            element={<PurchaseSuccess cooldown />}
          />
          <Route path="/purchases/:id/success" element={<PurchaseSuccess />} />
          <Route
            path="*"
            element={
              <>
                <PageHeader title="Essa página não está aqui." />
                <a className="button primary" href="/">
                  Voltar ao início
                </a>
              </>
            }
          />
        </Route>
      </Route>
    </Routes>
  );
}
