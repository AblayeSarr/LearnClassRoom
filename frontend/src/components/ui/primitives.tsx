import {
  forwardRef,
  useId,
  useState,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  Inbox,
  TriangleAlert,
} from 'lucide-react'

type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'success'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
  fullWidth?: boolean
  icon?: ReactNode
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  icon,
  className = '',
  children,
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  const classes = [
    'btn',
    `btn--${variant}`,
    size !== 'md' && `btn--${size}`,
    fullWidth && 'btn--block',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <span className="btn__spinner" aria-hidden="true" />}
      {icon}
      {children}
    </button>
  )
}

function FieldWrapper({
  label,
  hint,
  error,
  htmlFor,
  children,
  className = '',
}: {
  label?: string
  hint?: string
  error?: string
  htmlFor?: string
  children: ReactNode
  className?: string
}) {
  return (
    <div className={`field ${className}`}>
      {label && (
        <label className="field__label" htmlFor={htmlFor}>
          {label}
        </label>
      )}
      {children}
      {error ? (
        <span className="field__error" role="alert">
          {error}
        </span>
      ) : (
        hint && <span className="field__hint">{hint}</span>
      )}
    </div>
  )
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string
  hint?: string
  error?: string
  icon?: ReactNode
  wrapperClassName?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  function Input(
    {
      label,
      hint,
      error,
      icon,
      wrapperClassName = '',
      className = '',
      id,
      ...props
    },
    ref,
  ) {
    const generatedId = useId()
    const inputId = id ?? generatedId
    const input = (
      <input
        ref={ref}
        id={inputId}
        className={`input ${className}`}
        aria-invalid={Boolean(error)}
        {...props}
      />
    )

    return (
      <FieldWrapper
        label={label}
        hint={hint}
        error={error}
        htmlFor={inputId}
        className={wrapperClassName}
      >
        {icon ? (
          <span className="input-wrapper">
            <span className="input-wrapper__icon" aria-hidden="true">
              {icon}
            </span>
            {input}
          </span>
        ) : (
          input
        )}
      </FieldWrapper>
    )
  },
)

type PasswordInputProps = Omit<InputProps, 'type'>

export const PasswordInput = forwardRef<
  HTMLInputElement,
  PasswordInputProps
>(function PasswordInput(
  {
    label,
    hint,
    error,
    icon,
    wrapperClassName = '',
    className = '',
    id,
    ...props
  },
  ref,
) {
  const [visible, setVisible] = useState(false)
  const generatedId = useId()
  const inputId = id ?? generatedId

  const input = (
    <input
      ref={ref}
      id={inputId}
      type={visible ? 'text' : 'password'}
      className={`input ${className}`}
      aria-invalid={Boolean(error)}
      {...props}
    />
  )

  return (
    <FieldWrapper
      label={label}
      hint={hint}
      error={error}
      htmlFor={inputId}
      className={wrapperClassName}
    >
      <div className="password-field">
        {icon ? (
          <span className="input-wrapper">
            <span className="input-wrapper__icon" aria-hidden="true">
              {icon}
            </span>
            {input}
          </span>
        ) : (
          input
        )}
        <button
          type="button"
          className="password-field__toggle"
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </FieldWrapper>
  )
})

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string
  hint?: string
  error?: string
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea({ label, hint, error, className = '', id, ...props }, ref) {
    const generatedId = useId()

    return (
      <FieldWrapper label={label} hint={hint} error={error} htmlFor={id ?? generatedId}>
        <textarea
          ref={ref}
          id={id ?? generatedId}
          className={`textarea ${className}`}
          aria-invalid={Boolean(error)}
          {...props}
        />
      </FieldWrapper>
    )
  },
)

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string
  hint?: string
  error?: string
  options?: Array<{ value: string; label: string }>
  placeholder?: string
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  function Select(
    {
      label,
      hint,
      error,
      options = [],
      placeholder,
      children,
      className = '',
      id,
      ...props
    },
    ref,
  ) {
    const generatedId = useId()

    return (
      <FieldWrapper label={label} hint={hint} error={error} htmlFor={id ?? generatedId}>
        <select
          ref={ref}
          id={id ?? generatedId}
          className={`select ${className}`}
          aria-invalid={Boolean(error)}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
          {children}
        </select>
      </FieldWrapper>
    )
  },
)

export function Card({
  children,
  className = '',
  padding = 'md',
  hover = false,
  flat = false,
  ...props
}: HTMLAttributes<HTMLDivElement> & {
  padding?: 'none' | 'sm' | 'md' | 'lg'
  hover?: boolean
  flat?: boolean
}) {
  return (
    <div
      className={[
        'card',
        `card--${padding}`,
        hover && 'card--hover',
        flat && 'card--flat',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </div>
  )
}

type Tone = 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'

export function Badge({
  children,
  tone = 'neutral',
  dot = false,
  className = '',
}: {
  children: ReactNode
  tone?: Tone
  dot?: boolean
  className?: string
}) {
  return (
    <span className={`badge badge--${tone} ${className}`}>
      {dot && <span className="badge__dot" aria-hidden="true" />}
      {children}
    </span>
  )
}

const ALERT_ICONS: Record<string, ReactNode> = {
  success: <CheckCircle2 size={20} />,
  error: <AlertCircle size={20} />,
  warning: <TriangleAlert size={20} />,
  info: <Info size={20} />,
}

export function Alert({
  children,
  tone = 'info',
  title,
}: {
  children: ReactNode
  tone?: 'success' | 'error' | 'warning' | 'info'
  title?: string
}) {
  return (
    <div className={`alert alert--${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      <span className="alert__icon" aria-hidden="true">
        {ALERT_ICONS[tone]}
      </span>
      <div>
        {title && <strong>{title}</strong>}
        {title && <br />}
        {children}
      </div>
    </div>
  )
}

export function Spinner({ size = 28 }: { size?: number }) {
  return (
    <span
      className="spinner"
      style={{ width: size, height: size }}
      role="status"
      aria-label="Chargement"
    />
  )
}

export function Skeleton({
  width = '100%',
  height = 16,
  circle = false,
  className = '',
}: {
  width?: string | number
  height?: string | number
  circle?: boolean
  className?: string
}) {
  return (
    <span
      className={`skeleton ${circle ? 'skeleton--circle' : ''} ${className}`}
      style={{ width, height }}
    />
  )
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="empty-state">
      <div className="empty-state__icon" aria-hidden="true">
        {icon ?? <Inbox size={30} />}
      </div>
      <h3 className="empty-state__title">{title}</h3>
      {description && <p className="empty-state__description">{description}</p>}
      {action}
    </div>
  )
}

export function ProgressBar({
  value,
  label,
  showValue = true,
}: {
  value: number
  label?: string
  showValue?: boolean
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)))

  return (
    <div className="progress">
      {(label || showValue) && (
        <div className="progress__meta">
          <span>{label}</span>
          {showValue && <span>{clamped}%</span>}
        </div>
      )}
      <div
        className="progress__track"
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="progress__bar" style={{ width: `${clamped}%` }} />
      </div>
    </div>
  )
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  backTo,
  backLabel = 'Retour',
}: {
  eyebrow?: string
  title: string
  description?: string
  actions?: ReactNode
  backTo?: string
  backLabel?: string
}) {
  return (
    <header className="page-header">
      <div>
        {eyebrow && <span className="page-header__eyebrow">{eyebrow}</span>}
        <h1 className="page-header__title">{title}</h1>
        {description && <p className="page-header__description">{description}</p>}
      </div>
      <div className="page-header__side">
        {backTo && (
          <Link to={backTo} className="page-header__back">
            <ArrowLeft size={15} /> {backLabel}
          </Link>
        )}
        {actions && <div className="page-header__actions">{actions}</div>}
      </div>
    </header>
  )
}

export function StatCard({
  label,
  value,
  icon,
  tone = 'primary',
  hint,
  loading = false,
}: {
  label: string
  value: string | number
  icon: ReactNode
  tone?: Tone
  hint?: string
  loading?: boolean
}) {
  return (
    <div className="stat-card">
      <span className={`stat-card__icon stat-card__icon--${tone}`} aria-hidden="true">
        {icon}
      </span>
      <div>
        <div className="stat-card__label">{label}</div>
        {loading ? (
          <Skeleton width={60} height={28} />
        ) : (
          <div className="stat-card__value">{value}</div>
        )}
        {hint && <div className="stat-card__hint">{hint}</div>}
      </div>
    </div>
  )
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: Array<{ value: T; label: string }>
  value: T
  onChange: (value: T) => void
  label?: string
}) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className="segmented__btn"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
