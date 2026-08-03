import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { FiArrowRight, FiMail } from 'react-icons/fi'
import { AuthLayout } from '@/core/layout/AuthLayout'
import { Button } from '@/core/components/Button'
import { Input, PasswordInput } from '@/core/components/Input'
import { useAuth } from '@/core/shared/AuthContext'
import { getErrorMessage } from '@/core/services/httpClient'
import { getHomeRoute, isValidEmail } from '@/core/shared/formatters'

export function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})
  const [loading, setLoading] = useState(false)

  const { login } = useAuth()
  const navigate = useNavigate()

  const validate = () => {
    const next: typeof errors = {}
    if (!email.trim()) next.email = 'Informe o seu e-mail.'
    else if (!isValidEmail(email)) next.email = 'E-mail invalido.'
    if (!password) next.password = 'Informe a sua senha.'

    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!validate()) return

    setLoading(true)
    try {
      const user = await login({ email: email.trim(), password })
      toast.success(`Bem-vindo de volta, ${user.name.split(' ')[0]}!`)
      navigate(getHomeRoute(user.role), { replace: true })
    } catch (error) {
      toast.error(getErrorMessage(error, 'Nao foi possivel entrar.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Entrar na sua conta"
      subtitle="Agende coletas, acompanhe o status e veja o impacto que voce ja gerou."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Input
          label="E-mail"
          type="email"
          icon={FiMail}
          autoComplete="email"
          placeholder="voce@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
          required
        />

        <div>
          <PasswordInput
            label="Senha"
            autoComplete="current-password"
            placeholder="Sua senha"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
            required
          />
          <div className="mt-2 text-right">
            <Link
              to="/recuperar-senha"
              className="text-sm font-medium text-eco-700 hover:underline dark:text-eco-400"
            >
              Esqueci a senha
            </Link>
          </div>
        </div>

        <Button type="submit" size="lg" fullWidth loading={loading} icon={FiArrowRight} iconPosition="right">
          Entrar
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-slate-600 dark:text-slate-400">
        Ainda nao tem conta?{' '}
        <Link to="/cadastro" className="font-semibold text-eco-700 hover:underline dark:text-eco-400">
          Fazer novo cadastro
        </Link>
      </p>
    </AuthLayout>
  )
}
