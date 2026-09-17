import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  Button,
  Card,
  CurrencyInput,
  EmptyState,
  Feedback,
  Field,
  Icon,
  ImpactBadge,
  ImpactBar,
  PageHeader,
  ResourceState,
} from "../components/ui";
import { useResource } from "../hooks/useResource";
import type { Goal, Purchase } from "../models";
import { api, errorMessage, formError } from "../services/api";
import {
  date,
  decisions,
  impacts,
  money,
  number,
  remaining,
} from "../utils/format";
interface AnalysisForm {
  productName: string;
  price: number;
  payment: "cash" | "installments";
  installmentCount: number;
  goalId: string;
}
export function NewAnalysis() {
  const navigate = useNavigate(),
    goals = useResource<Goal[]>("/goals"),
    [error, setError] = useState("");
  const {
    register,
    control,
    watch,
    handleSubmit,
    setError: setFieldError,
    formState: { errors, isValid, isSubmitting },
  } = useForm<AnalysisForm>({
    mode: "onChange",
    defaultValues: {
      productName: "",
      price: 0,
      payment: "cash",
      installmentCount: 2,
      goalId: "",
    },
    shouldUnregister: true,
  });
  const payment = watch("payment");
  async function submit(values: AnalysisForm) {
    setError("");
    try {
      const { data } = await api.post<Purchase>("/purchases/analyze", {
        productName: values.productName,
        price: values.price,
        installmentCount:
          values.payment === "cash" ? 1 : values.installmentCount,
        goalId: values.goalId ? Number(values.goalId) : null,
      });
      navigate("/purchases/" + data.id + "/result");
    } catch (e) {
      setError(formError(e, setFieldError));
    }
  }
  return (
    <>
      <PageHeader
        title="O que você quer comprar?"
        subtitle="Vamos colocar essa escolha em perspectiva."
        back="/"
      />
      <form className="stack" onSubmit={handleSubmit(submit)} noValidate>
        <Field
          name="productName"
          label="Produto"
          error={errors.productName?.message}
        >
          <input
            id="productName"
            placeholder="Ex.: um novo fone de ouvido"
            maxLength={150}
            {...register("productName", {
              required: "Informe o produto.",
              validate: (value) => !!value.trim() || "Informe o produto.",
              maxLength: 150,
            })}
          />
        </Field>
        <CurrencyInput
          control={control}
          name="price"
          label="Preço total"
          positive
        />
        <fieldset>
          <legend>Como pretende pagar?</legend>
          <div className="choice-grid">
            {[
              ["cash", "À vista"],
              ["installments", "Parcelado"],
            ].map(([value, label]) => (
              <label
                className={"choice " + (payment === value ? "selected" : "")}
                key={value}
              >
                <input type="radio" value={value} {...register("payment")} />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {payment === "installments" && (
          <Field
            name="installmentCount"
            label="Número de parcelas"
            error={errors.installmentCount?.message}
          >
            <input
              id="installmentCount"
              type="number"
              inputMode="numeric"
              min="2"
              max="360"
              step="1"
              {...register("installmentCount", {
                valueAsNumber: true,
                required: "Informe as parcelas.",
                validate: (value) =>
                  (Number.isInteger(value) && value >= 2 && value <= 360) ||
                  "Informe um inteiro entre 2 e 360.",
              })}
            />
          </Field>
        )}
        <Field
          name="goalId"
          label="Essa compra afeta alguma meta?"
          hint="Opcional. Compare a compra com algo que você quer conquistar."
        >
          <select id="goalId" {...register("goalId")} disabled={goals.loading}>
            <option value="">Sem meta vinculada</option>
            {goals.data?.map((goal) => (
              <option key={goal.id} value={goal.id}>
                {goal.name}
              </option>
            ))}
          </select>
        </Field>
        {goals.error && (
          <Feedback>
            Não foi possível carregar suas metas.{" "}
            <button type="button" className="text-link" onClick={goals.reload}>
              Tentar novamente
            </button>
          </Feedback>
        )}
        <Feedback>{error}</Feedback>
        <Button type="submit" disabled={!isValid} busy={isSubmitting}>
          Analisar compra <Icon name="arrow" size={18} />
        </Button>
        <p className="quiet-note">
          Entender o impacto é o primeiro passo. A escolha é sua.
        </p>
      </form>
    </>
  );
}
function useNow() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}
function PurchaseSummary({ purchase }: { purchase: Purchase }) {
  return (
    <Card>
      <dl className="summary">
        <div>
          <dt>Produto</dt>
          <dd>{purchase.productName}</dd>
        </div>
        <div>
          <dt>Preço total</dt>
          <dd>{money(purchase.price)}</dd>
        </div>
        <div>
          <dt>Impacto</dt>
          <dd>
            <ImpactBadge level={purchase.impactLevel} />
          </dd>
        </div>
        <div>
          <dt>Pagamento</dt>
          <dd>
            {purchase.installment.count > 1
              ? purchase.installment.count +
                " × " +
                money(purchase.installment.value)
              : "À vista"}
          </dd>
        </div>
      </dl>
    </Card>
  );
}
export function PurchaseDetails({ result = false }: { result?: boolean }) {
  const { id } = useParams(),
    resource = useResource<Purchase>("/purchases/" + id),
    now = useNow();
  const p = resource.data,
    waiting = p?.cooldownUntil && new Date(p.cooldownUntil).getTime() > now;
  return (
    <>
      <PageHeader
        title={result ? "Sua compra, em perspectiva." : "Detalhes da compra"}
        subtitle={
          result ? "Um pouco de contexto. Nenhum julgamento." : undefined
        }
        back={result ? "/analyze" : "/history"}
      />
      <ResourceState {...resource} />
      {p && !resource.loading && !resource.error && (
        <>
          <div className="purchase-title">
            <span className="eyebrow">{p.productName}</span>
            <h2>{money(p.price)}</h2>
            {!result && (
              <p className="muted">Analisado em {date(p.createdAt)}</p>
            )}
          </div>
          <Card>
            <div className="row">
              <h3>Impacto no seu orçamento</h3>
              <ImpactBadge level={p.impactLevel} />
            </div>
            <ImpactBar level={p.impactLevel} />
          </Card>
          <div className="metric-grid">
            <Card>
              <span className="metric-value">
                {p.freeMoneyPercentage === null
                  ? "Sem margem"
                  : number(p.freeMoneyPercentage) + "%"}
              </span>
              <p className="muted">
                {p.freeMoneyPercentage === null
                  ? "Seus compromissos já ocupam a renda mensal."
                  : "do seu dinheiro livre mensal"}
              </p>
            </Card>
            <Card>
              <span className="metric-value">
                {number(p.workHoursCost)} <small>h</small>
              </span>
              <p className="muted">de trabalho para esta compra</p>
            </Card>
          </div>
          {p.installment.count > 1 ? (
            <Card className="installment-card">
              <span className="eyebrow">NO SEU MÊS A MÊS</span>
              <h2>
                {money(p.installment.value)} <small>/ mês</small>
              </h2>
              <p className="muted">
                durante {p.installment.count} meses · total {money(p.price)}
              </p>
              <dl className="summary mt-4">
                <div>
                  <dt>Renda comprometida pela nova parcela</dt>
                  <dd>{number(p.incomeCommitmentPercentage)}%</dd>
                </div>
                <div>
                  <dt>Total mensal em parcelas após a compra</dt>
                  <dd>{money(p.totalMonthlyCommitment)}</dd>
                </div>
              </dl>
              <small className="muted">
                Estimativa sem juros. Pode haver ajuste de centavos entre
                parcelas.
              </small>
            </Card>
          ) : (
            <Card className="mt-4">
              <div className="row">
                <span>Pagamento à vista</span>
                <strong>{money(p.price)}</strong>
              </div>
            </Card>
          )}
          {p.goalImpact && (
            <Card className="goal-impact">
              <span className="icon-tile">
                <Icon name="goal" />
              </span>
              <div>
                <h3>{p.goalImpact.goalName}</h3>
                <p>
                  {p.goalImpact.estimatedDelayDays === null
                    ? "Defina uma contribuição mensal maior que zero para estimar o atraso."
                    : "Essa meta pode atrasar aproximadamente " +
                      number(p.goalImpact.estimatedDelayDays) +
                      " dias."}
                </p>
                <small className="muted">
                  Estimativa simplificada com a contribuição mensal informada.
                </small>
              </div>
            </Card>
          )}
          <p className="quiet-note">
            Uma fotografia do seu orçamento no momento da análise.
          </p>
          {p.decision === "Pending" || p.decision === "CoolingDown" ? (
            waiting ? (
              <Link
                className="button secondary"
                to={"/purchases/" + p.id + "/cooldown"}
              >
                <Icon name="pause" /> Ver compra pausada
              </Link>
            ) : (
              <Link
                className="button primary"
                to={"/purchases/" + p.id + "/decision"}
              >
                {p.decision === "CoolingDown"
                  ? "Revisar minha decisão"
                  : "Como você quer seguir?"}
                <Icon name="arrow" size={18} />
              </Link>
            )
          ) : (
            <Feedback success>
              {decisions[p.decision]}. Sua decisão está registrada.
            </Feedback>
          )}
        </>
      )}
    </>
  );
}
export function DecisionPage({
  action,
}: {
  action?: "purchase" | "cancel" | "cooldown";
}) {
  const { id } = useParams(),
    resource = useResource<Purchase>("/purchases/" + id),
    navigate = useNavigate(),
    now = useNow();
  const [error, setError] = useState("");
  const {
    register,
    handleSubmit,
    watch,
    formState: { isSubmitting, isValid },
  } = useForm<{ hours: string }>({
    mode: "onChange",
    defaultValues: { hours: "24" },
  });
  const p = resource.data,
    selected = watch("hours"),
    waiting = p?.cooldownUntil && new Date(p.cooldownUntil).getTime() > now;
  async function submit(values: { hours: string }) {
    setError("");
    try {
      await api.post(
        "/purchases/" + id + "/" + action,
        action === "cooldown" ? { hours: Number(values.hours) } : {},
      );
      navigate(
        "/purchases/" + id + (action === "cooldown" ? "/cooldown" : "/success"),
      );
    } catch (e) {
      setError(errorMessage(e));
      resource.reload();
    }
  }
  return (
    <>
      <PageHeader
        title={
          action === "purchase"
            ? "Seguir com a compra"
            : action === "cancel"
              ? "Deixar essa compra passar"
              : action === "cooldown"
                ? "Um tempo para pensar."
                : "A decisão é sua."
        }
        back={"/purchases/" + id}
      />
      <ResourceState {...resource} />
      <Feedback>{error}</Feedback>
      {p &&
        !resource.loading &&
        !resource.error &&
        (p.decision === "Purchased" || p.decision === "Cancelled" ? (
          <>
            <Feedback success>
              {decisions[p.decision]}. Esta decisão já foi registrada.
            </Feedback>
            <Link className="button secondary" to={"/purchases/" + id}>
              Ver detalhes
            </Link>
          </>
        ) : waiting ? (
          <>
            <Feedback success>Sua pausa ainda está em andamento.</Feedback>
            <Link
              className="button primary"
              to={"/purchases/" + id + "/cooldown"}
            >
              Acompanhar pausa
            </Link>
          </>
        ) : !action ? (
          <>
            <PurchaseSummary purchase={p} />
            <p className="muted mt-6">
              Você já tem mais contexto. Escolha o próximo passo no seu tempo.
            </p>
            <div className="stack mt-6">
              <Link
                className="button primary"
                to={"/purchases/" + id + "/wait"}
              >
                <Icon name="pause" /> Esperar
              </Link>
              <Link
                className="button secondary"
                to={"/purchases/" + id + "/buy"}
              >
                Comprar mesmo assim
              </Link>
              <Link
                className="button ghost"
                to={"/purchases/" + id + "/cancel"}
              >
                Desistir da compra
              </Link>
            </div>
          </>
        ) : (
          <form className="stack" onSubmit={handleSubmit(submit)}>
            {action === "cooldown" ? (
              <>
                <p className="muted">
                  Esperar um pouco pode ajudar você a decidir com mais clareza.
                </p>
                <fieldset>
                  <legend>Quanto tempo você quer esperar?</legend>
                  <div className="choice-grid duration-grid">
                    {[
                      ["24", "24 horas"],
                      ["48", "48 horas"],
                      ["72", "72 horas"],
                      ["168", "7 dias"],
                    ].map(([value, label]) => (
                      <label
                        key={value}
                        className={
                          "choice " + (selected === value ? "selected" : "")
                        }
                      >
                        <input
                          type="radio"
                          value={value}
                          {...register("hours", { required: true })}
                        />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              </>
            ) : action === "purchase" ? (
              <>
                <p className="muted">Você decidiu continuar com esta compra.</p>
                <PurchaseSummary purchase={p} />
                <p className="quiet-note">
                  O Fric. apenas registra sua decisão. Nenhum pagamento será
                  realizado.
                </p>
              </>
            ) : (
              <>
                <p className="muted">Você decidiu não realizar esta compra.</p>
                <Card className="preserved">
                  <Icon name="check" size={28} />
                  <h2>{money(p.price)}</h2>
                  <p>preservados</p>
                  <div className="balance-divider" />
                  <strong>
                    {number(p.workHoursCost)} horas de trabalho preservadas
                  </strong>
                </Card>
              </>
            )}
            <Button type="submit" busy={isSubmitting} disabled={!isValid}>
              {action === "cooldown"
                ? "Iniciar pausa"
                : action === "purchase"
                  ? "Confirmar decisão"
                  : "Confirmar"}
            </Button>
          </form>
        ))}
    </>
  );
}
export function PurchaseSuccess({ cooldown = false }: { cooldown?: boolean }) {
  const { id } = useParams(),
    resource = useResource<Purchase>("/purchases/" + id),
    now = useNow(),
    p = resource.data;
  const until = p?.cooldownUntil,
    waiting = !!until && new Date(until).getTime() > now;
  return (
    <>
      <ResourceState {...resource} />
      {p && !resource.loading && !resource.error && (
        <div className="success-screen">
          <span className="success-icon">
            <Icon name={cooldown && waiting ? "pause" : "check"} size={32} />
          </span>
          <h1>
            {cooldown && p.decision === "CoolingDown"
              ? waiting
                ? "Compra pausada."
                : "Sua pausa terminou."
              : "Decisão registrada."}
          </h1>
          <p className="muted">
            {p.productName} · {money(p.price)}
          </p>
          {cooldown && p.decision === "CoolingDown" ? (
            <Card>
              <p>
                {waiting
                  ? "Você poderá revisar essa decisão em:"
                  : "Como essa compra faz sentido para você agora?"}
              </p>
              {waiting ? (
                <>
                  <h2 className="mt-4">{remaining(until!, now)}</h2>
                  <p className="muted mt-4">
                    Até{" "}
                    {new Intl.DateTimeFormat("pt-BR", {
                      dateStyle: "short",
                      timeStyle: "short",
                    }).format(new Date(until!))}
                  </p>
                  <small className="muted">
                    Volte aqui quando quiser. Não enviamos notificações.
                  </small>
                </>
              ) : (
                <Link
                  className="button primary mt-6"
                  to={"/purchases/" + id + "/decision"}
                >
                  Revisar decisão
                </Link>
              )}
            </Card>
          ) : (
            <Feedback success>{decisions[p.decision]}</Feedback>
          )}
          <Link className="button primary mt-6" to="/">
            Voltar ao início
          </Link>
          <Link className="button ghost" to={"/purchases/" + id}>
            Ver detalhes da compra
          </Link>
        </div>
      )}
    </>
  );
}
export function History() {
  const resource = useResource<Purchase[]>("/purchases"),
    now = useNow();
  return (
    <>
      <PageHeader
        title="Suas escolhas"
        subtitle="Cada decisão faz parte do seu caminho."
      />
      <ResourceState {...resource} />
      {resource.data &&
        !resource.loading &&
        !resource.error &&
        (resource.data.length === 0 ? (
          <EmptyState
            icon="history"
            title="Sua primeira pausa começa aqui."
            text="Depois de analisar uma compra, você poderá revisitá-la neste espaço."
            to="/analyze"
            action="Analisar uma compra"
          />
        ) : (
          <div className="stack tight">
            {resource.data.map((p) => (
              <Link
                to={"/purchases/" + p.id}
                key={p.id}
                className="card history-card"
              >
                <div className="row">
                  <h3>{p.productName}</h3>
                  <strong>{money(p.price)}</strong>
                </div>
                <div className="row">
                  <span className="muted">
                    Impacto {impacts[p.impactLevel].toLowerCase()}
                  </span>
                  <ImpactBadge level={p.impactLevel} />
                </div>
                <div className="history-footer">
                  <span
                    className={
                      p.decision === "CoolingDown" ? "paused-label" : ""
                    }
                  >
                    {p.decision === "CoolingDown" &&
                    p.cooldownUntil &&
                    new Date(p.cooldownUntil).getTime() <= now
                      ? "Pausa concluída · revisar"
                      : decisions[p.decision]}
                  </span>
                  <time>{date(p.createdAt)}</time>
                </div>
              </Link>
            ))}
          </div>
        ))}
    </>
  );
}
