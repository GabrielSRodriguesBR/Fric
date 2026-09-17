import { useState } from "react";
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
  PageHeader,
  ResourceState,
} from "../components/ui";
import { useResource } from "../hooks/useResource";
import type { Goal, GoalInput } from "../models";
import { api, errorMessage, formError } from "../services/api";
import { date, money, number } from "../utils/format";
export function Goals() {
  const resource = useResource<Goal[]>("/goals");
  return (
    <>
      <PageHeader
        title="Suas metas"
        subtitle="Pequenos passos para o que importa para você."
      />
      <ResourceState {...resource} />
      {resource.data &&
        !resource.loading &&
        !resource.error &&
        (resource.data.length === 0 ? (
          <EmptyState
            icon="goal"
            title="O que você quer conquistar?"
            text="Uma meta dá contexto às suas próximas escolhas."
            to="/goals/new"
            action="Criar primeira meta"
          />
        ) : (
          <>
            <div className="stack">
              {resource.data.map((goal) => {
                const progress = Math.min(
                  (goal.currentAmount / goal.targetAmount) * 100,
                  100,
                );
                return (
                  <Link
                    key={goal.id}
                    to={"/goals/" + goal.id + "/edit"}
                    className="card goal-card"
                  >
                    <div className="row">
                      <span className="icon-tile">
                        <Icon name="goal" />
                      </span>
                      <Icon name="arrow" size={18} />
                    </div>
                    <h2>{goal.name}</h2>
                    <p>
                      <strong>{money(goal.currentAmount)}</strong>
                      <span className="muted">
                        {" "}
                        / {money(goal.targetAmount)}
                      </span>
                    </p>
                    <div className="progress-track">
                      <span style={{ width: progress + "%" }} />
                    </div>
                    <div className="row muted">
                      <span>{number(progress)}% do objetivo</span>
                      {goal.targetDate && <span>{date(goal.targetDate)}</span>}
                    </div>
                  </Link>
                );
              })}
            </div>
            <Link to="/goals/new" className="button primary mt-6">
              <Icon name="plus" /> Nova meta
            </Link>
          </>
        ))}
    </>
  );
}
export function GoalEditor() {
  const { id } = useParams();
  return id ? <LoadGoal id={id} /> : <GoalForm />;
}
function LoadGoal({ id }: { id: string }) {
  const resource = useResource<Goal>("/goals/" + id);
  return (
    <>
      <ResourceState {...resource} />
      {resource.data && !resource.loading && !resource.error && (
        <GoalForm goal={resource.data} />
      )}
    </>
  );
}
function GoalForm({ goal }: { goal?: Goal }) {
  const navigate = useNavigate(),
    [error, setError] = useState(""),
    [confirmDelete, setConfirmDelete] = useState(false),
    [deleting, setDeleting] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    setError: setFieldError,
    formState: { errors, isValid, isSubmitting },
  } = useForm<GoalInput>({
    mode: "onChange",
    defaultValues: goal || {
      name: "",
      targetAmount: 0,
      currentAmount: 0,
      monthlyContribution: 0,
      targetDate: null,
    },
  });
  async function submit(values: GoalInput) {
    setError("");
    try {
      await api.request({
        method: goal ? "put" : "post",
        url: "/goals" + (goal ? "/" + goal.id : ""),
        data: { ...values, targetDate: values.targetDate || null },
      });
      navigate("/goals");
    } catch (e) {
      setError(formError(e, setFieldError));
    }
  }
  async function remove() {
    setDeleting(true);
    setError("");
    try {
      await api.delete("/goals/" + goal!.id);
      navigate("/goals");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setDeleting(false);
    }
  }
  return (
    <>
      <PageHeader
        title={goal ? "Editar meta" : "Uma nova meta"}
        subtitle="Dê um destino para o dinheiro que você guarda."
        back="/goals"
      />
      <form className="stack" onSubmit={handleSubmit(submit)} noValidate>
        <Field name="name" label="Nome da meta" error={errors.name?.message}>
          <input
            id="name"
            placeholder="Ex.: minha próxima viagem"
            maxLength={100}
            {...register("name", {
              required: "Dê um nome à sua meta.",
              validate: (value) => !!value.trim() || "Informe um nome.",
              maxLength: 100,
            })}
          />
        </Field>
        <CurrencyInput
          control={control}
          name="targetAmount"
          label="Valor objetivo"
          positive
        />
        <CurrencyInput
          control={control}
          name="currentAmount"
          label="Quanto já possui"
        />
        <CurrencyInput
          control={control}
          name="monthlyContribution"
          label="Quanto pretende guardar por mês"
        />
        <Field
          name="targetDate"
          label="Data desejada (opcional)"
          error={errors.targetDate?.message}
          hint="Dia / mês / ano"
        >
          <input
            id="targetDate"
            type="date"
            lang="pt-BR"
            {...register("targetDate")}
          />
        </Field>
        <Feedback>{error}</Feedback>
        <Button type="submit" disabled={!isValid} busy={isSubmitting}>
          {goal ? "Salvar meta" : "Criar meta"}
        </Button>
      </form>
      {goal && (
        <div className="mt-6">
          {confirmDelete ? (
            <Card>
              <h3>Excluir esta meta?</h3>
              <p className="muted">
                Suas análises anteriores continuarão no histórico.
              </p>
              <div className="stack tight mt-4">
                <Button onClick={remove} busy={deleting} variant="secondary">
                  Confirmar exclusão
                </Button>
                <Button
                  variant="ghost"
                  disabled={deleting}
                  onClick={() => setConfirmDelete(false)}
                >
                  Manter meta
                </Button>
              </div>
            </Card>
          ) : (
            <Button variant="ghost" onClick={() => setConfirmDelete(true)}>
              Excluir meta
            </Button>
          )}
        </div>
      )}
    </>
  );
}
