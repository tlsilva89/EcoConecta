import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { FiArrowLeft, FiArrowRight, FiCheck, FiHelpCircle, FiMail } from 'react-icons/fi'
import { AuthLayout } from '@/core/layout/AuthLayout'
import { Button } from '@/core/components/Button'
import { Input, PasswordInput } from '@/core/components/Input'
import { authService } from '@/core/services/authService'
import { getErrorMessage } from '@/core/services/httpClient'
import { cn, getPasswordStrength, isValidEmail } from '@/core/shared/formatters'

/**
 * RN-03: recuperacao sem e-mail. Passo 1 busca a pergunta secreta do cadastro;
 * passo 2 valida a resposta e grava a nova senha.
 */
export function RecoverPasswordPage() {
  const [step, setStep] = useState<1 | 2>(1)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const [email, setEmail] = useState('')
  const [secretQuestion, setSecretQuestion] = useState('')
  const [secretAnswer, setSecretAnswer] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const navigate = useNavigate()
  const strength = getPasswordStrength(newPassword)

  const handleFindQuestion = async (event: FormEvent) => {
    event.preventDefault()

    if (!isValidEmail(email)) {
      setErrors({ email: 'Informe um e-mail valido.' })
      return
    }

    setErrors({})
    setLoading(true)
    try {
      const data = await authService.getSecretQuestion(email.trim())
      setSecretQuestion(data.secretQuestion)
      setStep(2)
    } catch (error) {
      toast.error(getErrorMessage(error, 'Nao foi possivel continuar.'))
    } finally {
      setLoading(false)
    }
  }

  const handleReset = async (event: FormEvent) => {
    event.preventDefault()

    const next: Record<string, string> = {}
    if (secretAnswer.trim().length < 2) next.secretAnswer = 'Informe a resposta.'
    if (newPassword.length < 8) next.newPassword = 'A senha deve ter ao menos 8 caracteres.'
    if (newPassword !== confirmPassword) next.confirmPassword = 'As senhas nao conferem.'

    setErrors(next)
    if (Object.keys(next).length > 0) return

    setLoading(true)
    try {
      await authService.recoverPassword({
        email: email.trim(),
        secretQuestion,
        secretAnswer,
        newPassword,
        confirmPassword,
      })
      toast.success('Senha redefinida! Faca login com a nova senha.')
      navigate('/login', { replace: true })
    } catch (error) {
      toast.error(getErrorMessage(error, 'Nao foi possivel redefinir a senha.'))
      setErrors({ secretAnswer: 'Verifique se a resposta esta correta.' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Recuperar acesso"
      subtitle={
        step === 1
          ? 'Informe o e-mail da sua conta para exibirmos a sua pergunta secreta.'
          : 'Responda a pergunta que voce escolheu no cadastro e defina uma nova senha.'
      }
    >
      {step === 1 ? (
        <form onSubmit={handleFindQuestion} noValidate className="space-y-4">
          <Input
            label="E-mail da conta"
            type="email"
            icon={FiMail}
            autoComplete="email"
            placeholder="voce@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
            required
          />

          <Button type="submit" size="lg" fullWidth loading={loading} icon={FiArrowRight} iconPosition="right">
            Continuar
          </Button>
        </form>
      ) : (
        <form onSubmit={handleReset} noValidate className="space-y-4">
          <div className="rounded-2xl border border-eco-200 bg-eco-50 p-4 dark:border-eco-900 dark:bg-eco-950/40">
            <p className="flex items-start gap-2 text-sm font-medium text-eco-900 dark:text-eco-200">
              <FiHelpCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
              {secretQuestion}
            </p>
          </div>

          <Input
            label="Sua resposta"
            placeholder="Digite exatamente o que voce cadastrou"
            autoComplete="off"
            autoFocus
            value={secretAnswer}
            onChange={(e) => setSecretAnswer(e.target.value)}
            error={errors.secretAnswer}
            hint="Maiusculas, acentos e espacos extras nao atrapalham."
            required
          />

          <div>
            <PasswordInput
              label="Nova senha"
              autoComplete="new-password"
              placeholder="Minimo de 8 caracteres"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              error={errors.newPassword}
              required
            />

            {newPassword && (
              <div className="mt-2">
                <div className="flex gap-1" aria-hidden>
                  {[1, 2, 3, 4].map((level) => (
                    <span
                      key={level}
                      className={cn(
                        'h-1 flex-1 rounded-full transition-colors',
                        strength.score >= level
                          ? strength.score <= 1
                            ? 'bg-red-500'
                            : strength.score === 2
                              ? 'bg-amber-500'
                              : 'bg-eco-500'
                          : 'bg-slate-200 dark:bg-slate-700',
                      )}
                    />
                  ))}
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Forca da senha: {strength.label}</p>
              </div>
            )}
          </div>

          <PasswordInput
            label="Confirmar nova senha"
            autoComplete="new-password"
            placeholder="Digite a senha novamente"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={errors.confirmPassword}
            required
          />

          <div className="flex gap-3">
            <Button type="button" variant="outline" size="lg" icon={FiArrowLeft} onClick={() => setStep(1)}>
              Voltar
            </Button>
            <Button type="submit" size="lg" fullWidth loading={loading} icon={FiCheck}>
              Redefinir senha
            </Button>
          </div>
        </form>
      )}

      <p className="mt-8 text-center text-sm text-slate-600 dark:text-slate-400">
        Lembrou a senha?{' '}
        <Link to="/login" className="font-semibold text-eco-700 hover:underline dark:text-eco-400">
          Voltar para o login
        </Link>
      </p>
    </AuthLayout>
  )
}
