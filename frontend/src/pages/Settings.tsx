import { Button, Card, PageHeader } from "../components/ui";
import { useAuth } from "../hooks/useAuth";
export function Settings() {
  const { auth, signOut } = useAuth();
  return (
    <>
      <PageHeader title="Configurações" back="/" />
      <Card>
        <span className="eyebrow">SUA CONTA</span>
        <p className="account-email">{auth?.email}</p>
        <p className="muted">
          O Fric. ajuda a entender o impacto de uma escolha. A decisão é sempre
          sua.
        </p>
        <div className="mt-6">
          <Button variant="secondary" onClick={signOut}>
            Sair da conta
          </Button>
        </div>
      </Card>
    </>
  );
}
