import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import {
  Button,
  Card,
  CurrencyInput,
  Feedback,
  Field,
  Icon,
  PageHeader,
} from "../components/ui";
import { useAuth } from "../hooks/useAuth";
import { api, formError } from "../services/api";
import type { Profile, ProfileInput } from "../models";
import { money } from "../utils/format";
const initial: ProfileInput = {
  monthlyNetIncome: 0,
  monthlyWorkHours: 176,
  currentBalance: 0,
  fixedMonthlyExpenses: 0,
  currentInstallmentsTotal: 0,
};
const steps: { key: keyof ProfileInput; title: string; hint: string }[] = [
  {
    key: "monthlyNetIncome",
    title: "Qual é sua renda líquida mensal?",
    hint: "O valor que chega até você, depois dos descontos.",
  },
  {
    key: "monthlyWorkHours",
    title: "Quantas horas você trabalha por mês?",
    hint: "Isso ajuda a traduzir o preço de uma compra em tempo.",
  },
  {
    key: "currentBalance",
    title: "Quanto você possui disponível atualmente?",
    hint: "Considere o dinheiro disponível nas suas contas.",
  },
  {
    key: "fixedMonthlyExpenses",
    title: "Quanto você possui em despesas fixas por mês?",
    hint: "Aluguel, contas e outros compromissos recorrentes.",
  },
  {
    key: "currentInstallmentsTotal",
    title: "Quanto já está comprometido com parcelas?",
    hint: "Some o valor mensal das parcelas que já estão em andamento.",
  },
];
export function Onboarding() {
  const { step = "1" } = useParams(),
    { state } = useLocation(),
    { profile } = useAuth();
  if (profile) return <Navigate to="/" replace />;
  const index = Number(step) - 1;
  if (
    index < 0 ||
    index > 5 ||
    !Number.isInteger(index) ||
    (index > 0 && !state?.draft)
  )
    return <Navigate to="/onboarding/1" replace />;
  return (
    <OnboardingStep key={step} index={index} draft={state?.draft || initial} />
  );
}
function OnboardingStep({
  index,
  draft,
}: {
  index: number;
  draft: ProfileInput;
}) {
  const navigate = useNavigate(),
    { setProfile } = useAuth(),
    [error, setError] = useState("");
  const {
    register,
    control,
    handleSubmit,
    setError: setFieldError,
    formState: { errors, isValid, isSubmitting },
  } = useForm<ProfileInput>({ defaultValues: draft, mode: "onChange" });
  const item = steps[index];
  async function next(values: ProfileInput) {
    const updated = { ...draft, ...values };
    if (index < 5) {
      navigate("/onboarding/" + (index + 2), { state: { draft: updated } });
      return;
    }
    try {
      const { data } = await api.post<Profile>("/profile", updated);
      setProfile(data);
      navigate("/", { replace: true });
    } catch (e) {
      setError(formError(e, setFieldError));
    }
  }
  return (
    <>
      <div className="onboarding-progress">
        <span>SEU PONTO DE PARTIDA</span>
        <span>{Math.min(index + 1, 5)} de 5</span>
      </div>
      <div className="progress-track">
        <span style={{ width: Math.min(index + 1, 5) * 20 + "%" }} />
      </div>
      <PageHeader
        title={item?.title || "Seu dinheiro, em perspectiva."}
        subtitle={
          item?.hint ||
          "Confira seu ponto de partida. Você pode ajustar tudo depois."
        }
      />
      <form className="stack" onSubmit={handleSubmit(next)} noValidate>
        {index === 5 ? (
          <FinancialSummary profile={draft} />
        ) : index === 1 ? (
          <Field
            name="monthlyWorkHours"
            label="Horas por mês"
            error={errors.monthlyWorkHours?.message}
          >
            <input
              id="monthlyWorkHours"
              type="number"
              min="0.01"
              max="744"
              step="0.01"
              inputMode="decimal"
              {...register("monthlyWorkHours", {
                valueAsNumber: true,
                validate: (value) =>
                  (Number.isFinite(value) &&
                    Math.abs(value * 100 - Math.round(value * 100)) <
                      0.000001) ||
                  "Use até duas casas decimais.",
                required: "Informe as horas.",
                min: {
                  value: 0.01,
                  message: "Informe um número maior que zero.",
                },
                max: { value: 744, message: "Use no máximo 744 horas." },
              })}
            />
          </Field>
        ) : (
          <CurrencyInput
            control={control}
            name={item.key}
            label={
              index === 0
                ? "Renda mensal"
                : index === 2
                  ? "Saldo disponível"
                  : index === 3
                    ? "Despesas mensais"
                    : "Parcelas por mês"
            }
            positive={index === 0}
          />
        )}
        <Feedback>{error}</Feedback>
        <Button type="submit" disabled={!isValid} busy={isSubmitting}>
          {index === 5 ? "Começar" : "Continuar"}{" "}
          <Icon name="arrow" size={18} />
        </Button>
        {index > 0 && (
          <Button
            type="button"
            variant="ghost"
            onClick={() =>
              navigate("/onboarding/" + index, { state: { draft } })
            }
          >
            Voltar
          </Button>
        )}
      </form>
    </>
  );
}
export function FinancialSummary({ profile }: { profile: ProfileInput }) {
  const free =
    profile.monthlyNetIncome -
    profile.fixedMonthlyExpenses -
    profile.currentInstallmentsTotal;
  return (
    <Card>
      <dl className="summary">
        <div>
          <dt>Renda mensal</dt>
          <dd>{money(profile.monthlyNetIncome)}</dd>
        </div>
        <div>
          <dt>Despesas fixas</dt>
          <dd>{money(profile.fixedMonthlyExpenses)}</dd>
        </div>
        <div>
          <dt>Parcelamentos</dt>
          <dd>{money(profile.currentInstallmentsTotal)}</dd>
        </div>
        <div className="summary-total">
          <dt>Dinheiro livre estimado</dt>
          <dd>{money(free)}</dd>
        </div>
      </dl>
    </Card>
  );
}
export function ProfilePage() {
  const { profile, setProfile } = useAuth(),
    [error, setError] = useState(""),
    [success, setSuccess] = useState("");
  const {
    register,
    control,
    handleSubmit,
    setError: setFieldError,
    formState: { errors, isValid, isSubmitting },
  } = useForm<ProfileInput>({
    defaultValues: profile || initial,
    mode: "onChange",
  });
  async function submit(values: ProfileInput) {
    setError("");
    setSuccess("");
    try {
      const { data } = await api.put<Profile>("/profile", values);
      setProfile(data);
      setSuccess(
        "Perfil atualizado. As próximas análises usarão esses valores.",
      );
    } catch (e) {
      setError(formError(e, setFieldError));
    }
  }
  return (
    <>
      <PageHeader
        title="Seu perfil financeiro"
        subtitle="Seu momento muda. Seus números também podem mudar."
      />
      <form className="stack" onSubmit={handleSubmit(submit)} noValidate>
        <CurrencyInput
          control={control}
          name="monthlyNetIncome"
          label="Renda líquida mensal"
          positive
        />
        <Field
          name="monthlyWorkHours"
          label="Horas trabalhadas por mês"
          error={errors.monthlyWorkHours?.message}
        >
          <input
            id="monthlyWorkHours"
            type="number"
            inputMode="decimal"
            step="0.01"
            {...register("monthlyWorkHours", {
              valueAsNumber: true,
              validate: (value) =>
                (Number.isFinite(value) &&
                  Math.abs(value * 100 - Math.round(value * 100)) < 0.000001) ||
                "Use até duas casas decimais.",
              required: "Informe as horas.",
              min: { value: 0.01, message: "Informe um valor maior que zero." },
              max: { value: 744, message: "Informe até 744 horas." },
            })}
          />
        </Field>
        <CurrencyInput
          control={control}
          name="currentBalance"
          label="Saldo atual"
        />
        <CurrencyInput
          control={control}
          name="fixedMonthlyExpenses"
          label="Despesas fixas mensais"
        />
        <CurrencyInput
          control={control}
          name="currentInstallmentsTotal"
          label="Parcelamentos atuais por mês"
        />
        <Feedback>{error}</Feedback>
        <Feedback success>{success}</Feedback>
        <Button type="submit" disabled={!isValid} busy={isSubmitting}>
          Salvar alterações
        </Button>
        <Link to="/settings" className="text-link">
          Configurações da conta
        </Link>
      </form>
    </>
  );
}
