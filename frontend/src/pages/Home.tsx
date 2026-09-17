import { Link } from "react-router-dom";
import { Card, Icon } from "../components/ui";
import { useAuth } from "../hooks/useAuth";
import { money } from "../utils/format";
export function Home() {
  const { profile } = useAuth();
  if (!profile) return null;
  return (
    <>
      <header className="home-header">
        <span className="eyebrow">NO SEU TEMPO. DO SEU JEITO.</span>
        <h1>
          Olá <span className="greeting-dot" />
        </h1>
        <p className="muted">Um pouco de contexto para sua próxima escolha.</p>
      </header>
      <section className="balance-card" aria-label="Resumo financeiro">
        <div className="balance-heading">
          <span>Dinheiro livre estimado</span>
          <Icon name="wallet" />
        </div>
        <div className="balance-value">{money(profile.freeMoney)}</div>
        <span className="balance-caption">
          por mês, depois dos compromissos
        </span>
        <div className="balance-divider" />
        <dl className="balance-breakdown">
          <div>
            <dt>Renda</dt>
            <dd>{money(profile.monthlyNetIncome)}</dd>
          </div>
          <div>
            <dt>Despesas</dt>
            <dd>{money(profile.fixedMonthlyExpenses)}</dd>
          </div>
          <div>
            <dt>Parcelamentos</dt>
            <dd>{money(profile.currentInstallmentsTotal)}</dd>
          </div>
        </dl>
      </section>
      {profile.freeMoney <= 0 && (
        <p className="muted mt-4">
          Seus compromissos já ocupam a renda mensal. As análises vão considerar
          esse contexto.
        </p>
      )}
      <Link to="/analyze" className="button primary main-cta">
        <Icon name="plus" /> Analisar uma compra <Icon name="arrow" size={19} />
      </Link>
      <div className="section-heading">
        <h2>Seu dinheiro, com intenção</h2>
      </div>
      <div className="stack tight">
        {[
          ["/goals", "goal", "Suas metas", "O que você quer tirar do papel."],
          [
            "/history",
            "history",
            "Histórico de escolhas",
            "Revisite suas análises e decisões.",
          ],
          [
            "/profile",
            "user",
            "Perfil financeiro",
            "Mantenha seu momento atualizado.",
          ],
        ].map(([to, icon, title, text]) => (
          <Link to={to} key={to} className="menu-card">
            <span className="icon-tile">
              <Icon name={icon} />
            </span>
            <div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
            <Icon name="arrow" size={18} />
          </Link>
        ))}
      </div>
      <Card className="pause-note">
        <Icon name="pause" />
        <p>
          Você não precisa decidir agora.
          <br />
          <span className="muted">Às vezes, uma pausa faz diferença.</span>
        </p>
      </Card>
    </>
  );
}
