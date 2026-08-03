import { useId, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import type { IconType } from 'react-icons'
import { FiAlertCircle, FiEye, FiEyeOff } from 'react-icons/fi'
import { cn } from '@/core/shared/formatters'

const fieldBase =
  'w-full rounded-xl border bg-white px-3.5 text-sm text-slate-900 transition-colors ' +
  'placeholder:text-slate-400 disabled:cursor-not-allowed disabled:bg-slate-50 ' +
  'dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:disabled:bg-slate-800'

const fieldNormal =
  'border-sand-200 hover:border-slate-300 focus:border-eco-600 dark:border-slate-700 dark:hover:border-slate-600'

const fieldError = 'border-red-400 focus:border-red-500 dark:border-red-500/70'

interface BaseFieldProps {
  label?: string
  error?: string
  hint?: string
  required?: boolean
}

/** Mensagem de erro acessivel, anunciada por leitores de tela. */
function FieldError({ id, message }: { id: string; message: string }) {
  return (
    <p id={id} role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400">
      <FiAlertCircle className="size-3.5 shrink-0" aria-hidden />
      {message}
    </p>
  )
}

interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'>, BaseFieldProps {
  icon?: IconType
  suffix?: ReactNode
}

export function Input({ label, error, hint, icon: Icon, suffix, className, required, id, ...rest }: InputProps) {
  const generatedId = useId()
  const fieldId = id ?? generatedId
  const errorId = `${fieldId}-error`
  const hintId = `${fieldId}-hint`

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={fieldId} className="label">
          {label}
          {required && <span className="ml-0.5 text-red-500" aria-hidden>*</span>}
        </label>
      )}

      <div className="relative">
        {Icon && (
          <Icon className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
        )}
        <input
          {...rest}
          id={fieldId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : hint ? hintId : undefined}
          className={cn(
            fieldBase,
            'h-11',
            error ? fieldError : fieldNormal,
            Icon && 'pl-10',
            suffix ? 'pr-11' : null,
            className,
          )}
        />
        {suffix && <div className="absolute right-1 top-1/2 -translate-y-1/2">{suffix}</div>}
      </div>

      {error ? <FieldError id={errorId} message={error} /> : hint ? <p id={hintId} className="hint">{hint}</p> : null}
    </div>
  )
}

export function PasswordInput({ label, error, hint, required, id, ...rest }: Omit<InputProps, 'type' | 'suffix'>) {
  const [visible, setVisible] = useState(false)

  return (
    <Input
      {...rest}
      id={id}
      label={label}
      error={error}
      hint={hint}
      required={required}
      type={visible ? 'text' : 'password'}
      suffix={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
          className="grid size-9 place-items-center rounded-lg text-slate-400 transition-colors hover:text-slate-600 dark:hover:text-slate-200"
        >
          {visible ? <FiEyeOff className="size-4" aria-hidden /> : <FiEye className="size-4" aria-hidden />}
        </button>
      }
    />
  )
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement>, BaseFieldProps {
  children: ReactNode
}

export function Select({ label, error, hint, className, required, id, children, ...rest }: SelectProps) {
  const generatedId = useId()
  const fieldId = id ?? generatedId
  const errorId = `${fieldId}-error`

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={fieldId} className="label">
          {label}
          {required && <span className="ml-0.5 text-red-500" aria-hidden>*</span>}
        </label>
      )}

      <select
        {...rest}
        id={fieldId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={cn(fieldBase, 'h-11 pr-9', error ? fieldError : fieldNormal, className)}
      >
        {children}
      </select>

      {error ? <FieldError id={errorId} message={error} /> : hint ? <p className="hint">{hint}</p> : null}
    </div>
  )
}

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement>, BaseFieldProps {}

export function Textarea({ label, error, hint, className, required, id, ...rest }: TextareaProps) {
  const generatedId = useId()
  const fieldId = id ?? generatedId
  const errorId = `${fieldId}-error`

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={fieldId} className="label">
          {label}
          {required && <span className="ml-0.5 text-red-500" aria-hidden>*</span>}
        </label>
      )}

      <textarea
        {...rest}
        id={fieldId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={cn(fieldBase, 'min-h-24 py-2.5 leading-relaxed', error ? fieldError : fieldNormal, className)}
      />

      {error ? <FieldError id={errorId} message={error} /> : hint ? <p className="hint">{hint}</p> : null}
    </div>
  )
}
