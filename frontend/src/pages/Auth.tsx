import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { Button, Feedback, Field } from "../components/ui";
import { useAuth } from "../hooks/useAuth";
import { api, formError } from "../services/api";
import type { AuthResponse } from "../models";
interface AuthForm {
  email: string;
  password: string;
  confirmPassword: string;
}
export function AuthPage({
  register: creating = false,
}: {
  register?: boolean;
}) {
  const { auth, signIn } = useAuth(),
    [error, setError] = useState("");
  const {
    register,
    handleSubmit,
    watch,
    setError: setFieldError,
    formState: { errors, isValid, isSubmitting },
  } = useForm<AuthForm>({ mode: "onChange" });
  if (auth) return <Navigate to="/" replace />;
  async function submit(values: AuthForm) {
    setError("");
    try {
      const { data } = await api.post<AuthResponse>(
        creating ? "/auth/register" : "/auth/login",
        values,
      );
      signIn(data);
    } catch (e) {
      setError(formError(e, setFieldError));
    }
  }
  return (
    <div className="auth-shell">
      <Link className="brand" to="/login">
        <span className="brand-symbol">
          <i />
          <i />
        </span>
        Fric<span>.</span>
      </Link>
      <div className="auth-intro">
        <span className="eyebrow">UMA PAUSA PARA DECIDIR</span>
        <h1>
          {creating
            ? "Mais clareza.\nDo seu jeito."
            : "Sua próxima compra,\ncom mais clareza."}
        </h1>
        <p className="muted">
          {creating
            ? "Crie sua conta e coloque suas escolhas em perspectiva."
            : "Entenda o impacto. A decisão continua sendo sua."}
        </p>
      </div>
      <form className="card stack" onSubmit={handleSubmit(submit)} noValidate>
        <h2>{creating ? "Criar sua conta" : "Bom ter você aqui."}</h2>
        <Field name="email" label="E-mail" error={errors.email?.message}>
          <input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="voce@exemplo.com"
            {...register("email", {
              required: "Informe seu e-mail.",
              maxLength: 254,
              pattern: {
                value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                message: "Informe um e-mail válido.",
              },
            })}
          />
        </Field>
        <Field
          name="password"
          label="Senha"
          hint={creating ? "Use pelo menos 8 caracteres." : undefined}
          error={errors.password?.message}
        >
          <input
            id="password"
            type="password"
            autoComplete={creating ? "new-password" : "current-password"}
            placeholder="Sua senha"
            {...register("password", {
              required: "Informe sua senha.",
              deps: creating ? ["confirmPassword"] : [],
              minLength: {
                value: creating ? 8 : 1,
                message: "Use pelo menos 8 caracteres.",
              },
              maxLength: { value: 128, message: "Use até 128 caracteres." },
            })}
          />
        </Field>
        {creating && (
          <Field
            name="confirmPassword"
            label="Confirmar senha"
            error={errors.confirmPassword?.message}
          >
            <input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              {...register("confirmPassword", {
                required: "Confirme sua senha.",
                validate: (value) =>
                  value === watch("password") || "As senhas devem ser iguais.",
              })}
            />
          </Field>
        )}
        <Feedback>{error}</Feedback>
        <Button type="submit" disabled={!isValid} busy={isSubmitting}>
          {creating ? "Criar conta" : "Entrar"}
        </Button>
        <p className="auth-switch">
          {creating ? "Já tem uma conta?" : "Primeira vez por aqui?"}{" "}
          <Link to={creating ? "/login" : "/register"}>
            {creating ? "Entrar" : "Criar conta"}
          </Link>
        </p>
      </form>
      <p className="quiet-note">Controle financeiro sem julgamento.</p>
    </div>
  );
}
