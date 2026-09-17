import type { ButtonHTMLAttributes, ReactNode } from "react";
import {
  Controller,
  type Control,
  type FieldValues,
  type Path,
} from "react-hook-form";
import { Link } from "react-router-dom";
import type { ImpactLevel } from "../models";
import { impacts, money } from "../utils/format";

export function Icon({ name, size = 22 }: { name: string; size?: number }) {
  const paths: Record<string, ReactNode> = {
    home: (
      <>
        <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" />
      </>
    ),
    goal: (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1" />
      </>
    ),
    history: (
      <>
        <path d="M3 11a9 9 0 1 1 2 7M3 4v7h7m2-5v6l4 2" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
      </>
    ),
    arrow: <path d="M5 12h14m-5-5 5 5-5 5" />,
    back: <path d="M19 12H5m5-5-5 5 5 5" />,
    pause: (
      <>
        <path d="M9 6v12m6-12v12" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    plus: <path d="M12 5v14M5 12h14" />,
    wallet: (
      <>
        <rect x="3" y="5" width="18" height="15" rx="3" />
        <path d="M3 8V5l13-3v3m5 7h-6v4h6" />
      </>
    ),
    settings: (
      <>
        <path d="M4 7h16M4 17h16" />
        <circle cx="8" cy="7" r="3" fill="currentColor" />
        <circle cx="16" cy="17" r="3" fill="currentColor" />
      </>
    ),
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name] || paths.arrow}
    </svg>
  );
}
export function Button({
  children,
  busy,
  variant = "primary",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  busy?: boolean;
  variant?: "primary" | "secondary" | "ghost";
}) {
  return (
    <button
      {...props}
      disabled={props.disabled || busy}
      className={"button " + variant + " " + (props.className || "")}
      aria-busy={busy}
    >
      {busy ? <span className="spinner" /> : children}
    </button>
  );
}
export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={"card " + className}>{children}</div>;
}
export function PageHeader({
  title,
  subtitle,
  back,
}: {
  title: string;
  subtitle?: string;
  back?: string;
}) {
  return (
    <header className="page-header">
      {back && (
        <Link to={back} className="back-link">
          <Icon name="back" size={18} /> Voltar
        </Link>
      )}
      <h1>{title}</h1>
      {subtitle && <p className="muted">{subtitle}</p>}
    </header>
  );
}
export function Field({
  label,
  name,
  error,
  hint,
  children,
}: {
  label: string;
  name: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      {children}
      {hint && (
        <small id={name + "-hint"} className="muted">
          {hint}
        </small>
      )}
      {error && (
        <small id={name + "-error"} className="field-error" role="alert">
          {error}
        </small>
      )}
    </div>
  );
}
export function CurrencyInput<T extends FieldValues>({
  control,
  name,
  label,
  positive = false,
}: {
  control: Control<T>;
  name: Path<T>;
  label: string;
  positive?: boolean;
}) {
  return (
    <Controller
      control={control}
      name={name}
      rules={{
        validate: (value) =>
          (Number.isFinite(value) &&
            value >= (positive ? 0.01 : 0) &&
            value <= 1_000_000_000) ||
          (positive
            ? "Informe um valor maior que zero, até R$ 1 bilhão."
            : "Informe um valor entre zero e R$ 1 bilhão."),
      }}
      render={({ field, fieldState }) => (
        <Field name={name} label={label} error={fieldState.error?.message}>
          <input
            id={name}
            ref={field.ref}
            name={field.name}
            inputMode="numeric"
            autoComplete="off"
            value={money(field.value || 0)}
            onBlur={field.onBlur}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, "");
              field.onChange(
                Math.min(Number(digits.slice(0, 12)) / 100, 1_000_000_000),
              );
            }}
            aria-invalid={!!fieldState.error}
            aria-describedby={fieldState.error ? name + "-error" : undefined}
          />
        </Field>
      )}
    />
  );
}
export function Feedback({
  children,
  success = false,
}: {
  children?: ReactNode;
  success?: boolean;
}) {
  return children ? (
    <div
      className={"feedback " + (success ? "success" : "error")}
      role={success ? "status" : "alert"}
    >
      {children}
    </div>
  ) : null;
}
export function Loading() {
  return (
    <div className="loading" role="status">
      <span className="spinner" /> Carregando…
    </div>
  );
}
export function ResourceState({
  loading,
  error,
  reload,
}: {
  loading: boolean;
  error: string;
  reload: () => void;
}) {
  return loading ? (
    <Loading />
  ) : error ? (
    <>
      <Feedback>{error}</Feedback>
      <Button variant="secondary" onClick={reload}>
        Tentar novamente
      </Button>
    </>
  ) : null;
}
export function ImpactBadge({ level }: { level: ImpactLevel }) {
  return <span className={"badge impact-" + level}>{impacts[level]}</span>;
}
export function ImpactBar({ level }: { level: ImpactLevel }) {
  return (
    <div
      className="impact-bar"
      role="img"
      aria-label={"Impacto " + impacts[level]}
    >
      {(["Low", "Moderate", "High", "VeryHigh"] as ImpactLevel[]).map(
        (item) => (
          <div key={item} className={item === level ? "selected" : ""}>
            <span className={"segment impact-" + item} />
            <small>{impacts[item]}</small>
          </div>
        ),
      )}
    </div>
  );
}
export function EmptyState({
  icon,
  title,
  text,
  to,
  action,
}: {
  icon: string;
  title: string;
  text: string;
  to: string;
  action: string;
}) {
  return (
    <Card className="empty">
      <span className="icon-tile">
        <Icon name={icon} size={26} />
      </span>
      <h2>{title}</h2>
      <p className="muted">{text}</p>
      <Link className="button primary" to={to}>
        {action}
      </Link>
    </Card>
  );
}
