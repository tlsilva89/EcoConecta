import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import {
  FiArrowLeft,
  FiArrowRight,
  FiCheck,
  FiCreditCard,
  FiEye,
  FiMail,
  FiPhone,
  FiShield,
  FiTruck,
  FiUser,
  FiUsers,
} from 'react-icons/fi'
import type { Address, AuthOptions, RegisterPayload, UserRole, VehicleType } from '@/core/models'
import { AuthLayout } from '@/core/layout/AuthLayout'
import { Button } from '@/core/components/Button'
import { Input, PasswordInput, Select, Textarea } from '@/core/components/Input'
import { PhotoUpload } from '@/core/components/PhotoUpload'
import { AddressFields, emptyAddress, validateAddress, type AddressErrors } from '@/core/components/AddressFields'
import { useAuth } from '@/core/shared/AuthContext'
import { authService } from '@/core/services/authService'
import { getErrorMessage } from '@/core/services/httpClient'
import {
  cn,
  getHomeRoute,
  getPasswordStrength,
  isValidDocument,
  isValidEmail,
  isValidPlate,
  maskDocument,
  maskPhone,
  maskPlate,
} from '@/core/shared/formatters'

type FieldErrors = Record<string, string>

const roleIcons: Record<UserRole, typeof FiUser> = {
  Residente: FiUser,
  Coletor: FiTruck,
  AdminVoluntario: FiEye,
}

const steps = ['Perfil', 'Seus dados', 'Seguranca'] as const

/**
 * O formulario tem muitos campos (endereco + seguranca + dados do coletor).
 * Dividir em 3 etapas evita a "parede de inputs" que costuma derrubar cadastros
 * no celular, publico majoritario da pesquisa.
 */
export function RegisterPage() {
  const [step, setStep] = useState(0)
  const [options, setOptions] = useState<AuthOptions | null>(null)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [addressErrors, setAddressErrors] = useState<AddressErrors>({})

  const [role, setRole] = useState<UserRole | ''>('')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState<Address>(emptyAddress)
  const [photoUrl, setPhotoUrl] = useState<string | undefined>()
  const [documentNumber, setDocumentNumber] = useState('')
  const [vehicleType, setVehicleType] = useState<VehicleType | ''>('')
  const [vehiclePlate, setVehiclePlate] = useState('')
  const [cooperativeName, setCooperativeName] = useState('')
  const [bio, setBio] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [secretQuestion, setSecretQuestion] = useState('')
  const [secretAnswer, setSecretAnswer] = useState('')

  const { register } = useAuth()
  const navigate = useNavigate()

  const isColetor = role === 'Coletor'
  const requiresPlate = options?.vehicleTypes.find((v) => v.value === vehicleType)?.requiresPlate ?? false
  const strength = getPasswordStrength(password)

  useEffect(() => {
    authService
      .getOptions()
      .then(setOptions)
      .catch(() => toast.error('Nao foi possivel carregar as opcoes do cadastro.'))
  }, [])

  const validateStep = (target: number): boolean => {
    const next: FieldErrors = {}
    let nextAddressErrors: AddressErrors = {}

    if (target === 0 && !role) {
      next.role = 'Escolha como voce vai usar a plataforma.'
    }

    if (target === 1) {
      if (name.trim().length < 3) next.name = 'Informe seu nome completo.'
      if (!email.trim()) next.email = 'Informe o seu e-mail.'
      else if (!isValidEmail(email)) next.email = 'E-mail invalido.'
      if (phone && phone.replace(/\D/g, '').length < 10) next.phone = 'Telefone incompleto.'

      nextAddressErrors = validateAddress(address)

      // Requisito critico da pesquisa: coletor entra na casa das pessoas.
      if (isColetor) {
        if (!photoUrl) next.photoUrl = 'A foto e obrigatoria para coletores.'
        if (!documentNumber.trim()) next.documentNumber = 'Informe seu CPF ou CNPJ.'
        else if (!isValidDocument(documentNumber)) next.documentNumber = 'CPF ou CNPJ invalido.'
        if (!vehicleType) next.vehicleType = 'Informe como voce faz a coleta.'
        if (requiresPlate && !vehiclePlate.trim()) next.vehiclePlate = 'Informe a placa do veiculo.'
        else if (requiresPlate && !isValidPlate(vehiclePlate)) next.vehiclePlate = 'Placa invalida (ABC1D23).'
      }
    }

    if (target === 2) {
      if (password.length < 8) next.password = 'A senha deve ter ao menos 8 caracteres.'
      if (password !== confirmPassword) next.confirmPassword = 'As senhas nao conferem.'
      if (!secretQuestion) next.secretQuestion = 'Escolha uma pergunta secreta.'
      if (secretAnswer.trim().length < 2) next.secretAnswer = 'Informe a resposta secreta.'
    }

    setErrors(next)
    setAddressErrors(nextAddressErrors)

    const valid = Object.keys(next).length === 0 && Object.keys(nextAddressErrors).length === 0
    if (!valid) toast.error('Revise os campos destacados.')
    return valid
  }

  const goNext = () => {
    if (validateStep(step)) setStep((s) => Math.min(s + 1, steps.length - 1))
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!validateStep(2)) return

    setLoading(true)
    try {
      const payload: RegisterPayload = {
        name: name.trim(),
        email: email.trim(),
        phone: phone || undefined,
        password,
        confirmPassword,
        role: role as UserRole,
        address,
        secretQuestion,
        secretAnswer,
        photoUrl,
        documentNumber: documentNumber || undefined,
        vehicleType: isColetor ? vehicleType : undefined,
        vehiclePlate: isColetor && requiresPlate ? vehiclePlate : undefined,
        cooperativeName: cooperativeName || undefined,
        bio: bio || undefined,
      }

      const user = await register(payload)
      toast.success(`Cadastro concluido! Bem-vindo ao EcoConecta, ${user.name.split(' ')[0]}.`)
      navigate(getHomeRoute(user.role), { replace: true })
    } catch (error) {
      toast.error(getErrorMessage(error, 'Nao foi possivel concluir o cadastro.'))
      // 409 e sempre e-mail duplicado: mandamos o usuario de volta ao campo certo.
      if (getErrorMessage(error).toLowerCase().includes('e-mail')) {
        setStep(1)
        setErrors({ email: 'Este e-mail ja esta cadastrado.' })
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Criar sua conta"
      subtitle="Leva menos de dois minutos. Voce escolhe seu perfil e a gente cuida do resto."
    >
      {/* Indicador de progresso */}
      <ol className="mb-8 flex items-center gap-2" aria-label="Etapas do cadastro">
        {steps.map((label, index) => (
          <li key={label} className="flex flex-1 items-center gap-2">
            <span
              aria-current={index === step ? 'step' : undefined}
              className={cn(
                'grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold transition-colors',
                index < step && 'bg-eco-600 text-white',
                index === step && 'bg-eco-600 text-white ring-4 ring-eco-100 dark:ring-eco-900',
                index > step && 'bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
              )}
            >
              {index < step ? <FiCheck className="size-3.5" aria-hidden /> : index + 1}
            </span>
            <span
              className={cn(
                'hidden text-xs font-medium sm:block',
                index === step ? 'text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400',
              )}
            >
              {label}
            </span>
            {index < steps.length - 1 && <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />}
          </li>
        ))}
      </ol>

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {/* ETAPA 1 — perfil */}
        {step === 0 && (
          <fieldset className="space-y-3">
            <legend className="label">Como voce vai usar o EcoConecta?</legend>

            {options?.roles.map((option) => {
              const Icon = roleIcons[option.value]
              const selected = role === option.value

              return (
                <label
                  key={option.value}
                  className={cn(
                    'flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition-colors',
                    selected
                      ? 'border-eco-600 bg-eco-50 ring-1 ring-eco-600 dark:bg-eco-950'
                      : 'border-sand-200 hover:border-eco-300 hover:bg-sand-50 dark:border-slate-700 dark:hover:bg-slate-800',
                  )}
                >
                  <input
                    type="radio"
                    name="role"
                    value={option.value}
                    checked={selected}
                    onChange={() => setRole(option.value)}
                    className="sr-only"
                  />
                  <span
                    className={cn(
                      'grid size-10 shrink-0 place-items-center rounded-xl',
                      selected
                        ? 'bg-eco-600 text-white'
                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
                    )}
                  >
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span>
                    <span className="block font-semibold text-slate-900 dark:text-white">{option.label}</span>
                    <span className="mt-0.5 block text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {option.description}
                    </span>
                  </span>
                </label>
              )
            })}

            {errors.role && (
              <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">{errors.role}</p>
            )}
          </fieldset>
        )}

        {/* ETAPA 2 — dados pessoais, endereco e (se coletor) dados de confianca */}
        {step === 1 && (
          <div className="space-y-5">
            <Input
              label="Nome completo"
              icon={FiUser}
              autoComplete="name"
              placeholder="Como voce se chama"
              value={name}
              onChange={(e) => setName(e.target.value)}
              error={errors.name}
              required
            />

            <div className="grid gap-4 sm:grid-cols-2">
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
              <Input
                label="Telefone"
                icon={FiPhone}
                inputMode="tel"
                autoComplete="tel"
                placeholder="(12) 99999-0000"
                value={phone}
                onChange={(e) => setPhone(maskPhone(e.target.value))}
                error={errors.phone}
                hint="Usado para o coletor falar com voce"
              />
            </div>

            <AddressFields
              value={address}
              onChange={setAddress}
              errors={addressErrors}
              legend={isColetor ? 'Onde voce atua' : 'Endereco de coleta'}
              description={
                isColetor
                  ? 'Usamos sua regiao para mostrar as coletas mais proximas de voce.'
                  : 'E aqui que o coletor vai buscar o material. Da para alterar em cada agendamento.'
              }
            />

            {isColetor && (
              <fieldset className="space-y-4 rounded-2xl border border-eco-200 bg-eco-50/50 p-4 dark:border-eco-900 dark:bg-eco-950/30">
                <legend className="flex items-center gap-1.5 px-2 text-sm font-semibold text-eco-800 dark:text-eco-300">
                  <FiShield className="size-4" aria-hidden />
                  Dados de confianca
                </legend>

                <p className="px-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Na pesquisa, o principal receio dos moradores foi receber estranhos em casa. Estes dados sao
                  exibidos para quem agenda a coleta e passam por verificacao da equipe.
                </p>

                <PhotoUpload
                  name={name}
                  value={photoUrl}
                  onChange={setPhotoUrl}
                  required
                  error={errors.photoUrl}
                  hint="Uma foto nitida do rosto transmite seguranca ao morador."
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="CPF ou CNPJ"
                    icon={FiCreditCard}
                    inputMode="numeric"
                    placeholder="000.000.000-00"
                    value={documentNumber}
                    onChange={(e) => setDocumentNumber(maskDocument(e.target.value))}
                    error={errors.documentNumber}
                    hint="Fica visivel apenas para a equipe."
                    required
                  />
                  <Select
                    label="Como voce faz a coleta"
                    value={vehicleType}
                    onChange={(e) => setVehicleType(e.target.value as VehicleType)}
                    error={errors.vehicleType}
                    required
                  >
                    <option value="">Selecione...</option>
                    {options?.vehicleTypes.map((v) => (
                      <option key={v.value} value={v.value}>
                        {v.label}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  {requiresPlate && (
                    <Input
                      label="Placa do veiculo"
                      placeholder="ABC1D23"
                      value={vehiclePlate}
                      onChange={(e) => setVehiclePlate(maskPlate(e.target.value))}
                      error={errors.vehiclePlate}
                      required
                    />
                  )}
                  <Input
                    label="Cooperativa"
                    icon={FiUsers}
                    placeholder="Nome da cooperativa (opcional)"
                    value={cooperativeName}
                    onChange={(e) => setCooperativeName(e.target.value)}
                  />
                </div>

                <Textarea
                  label="Apresentacao"
                  placeholder="Conte em poucas linhas ha quanto tempo voce trabalha com reciclagem."
                  maxLength={500}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  hint={`${bio.length}/500 caracteres`}
                />
              </fieldset>
            )}

            {!isColetor && (
              <PhotoUpload
                name={name}
                value={photoUrl}
                onChange={setPhotoUrl}
                hint="Opcional. Ajuda o coletor a te reconhecer na entrega."
              />
            )}
          </div>
        )}

        {/* ETAPA 3 — senha e recuperacao */}
        {step === 2 && (
          <div className="space-y-5">
            <div>
              <PasswordInput
                label="Senha"
                autoComplete="new-password"
                placeholder="Minimo de 8 caracteres"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={errors.password}
                required
              />

              {password && (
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
              label="Confirmar senha"
              autoComplete="new-password"
              placeholder="Digite a senha novamente"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={errors.confirmPassword}
              required
            />

            <fieldset className="space-y-4 rounded-2xl border border-sand-200 p-4 dark:border-slate-800">
              <legend className="px-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
                Recuperacao de senha
              </legend>
              <p className="px-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Nao enviamos e-mails de recuperacao. Se esquecer a senha, voce responde a pergunta abaixo para
                cadastrar uma nova — guarde bem essa resposta.
              </p>

              <Select
                label="Pergunta secreta"
                value={secretQuestion}
                onChange={(e) => setSecretQuestion(e.target.value)}
                error={errors.secretQuestion}
                required
              >
                <option value="">Selecione uma pergunta...</option>
                {options?.secretQuestions.map((question) => (
                  <option key={question} value={question}>
                    {question}
                  </option>
                ))}
              </Select>

              <Input
                label="Resposta secreta"
                placeholder="Sua resposta"
                autoComplete="off"
                value={secretAnswer}
                onChange={(e) => setSecretAnswer(e.target.value)}
                error={errors.secretAnswer}
                hint="Nao diferenciamos maiusculas, acentos ou espacos extras."
                required
              />
            </fieldset>
          </div>
        )}

        {/* Navegacao entre etapas */}
        <div className="flex gap-3 pt-1">
          {step > 0 && (
            <Button type="button" variant="outline" size="lg" icon={FiArrowLeft} onClick={() => setStep((s) => s - 1)}>
              Voltar
            </Button>
          )}

          {/*
            As chaves distintas sao obrigatorias: sem elas o React reaproveita o
            mesmo <button> e apenas troca type="button" por type="submit" durante
            o clique em "Continuar". O navegador entao dispara o submit da ultima
            etapa e o usuario chega na tela de seguranca ja coberto de erros.
          */}
          {step < steps.length - 1 ? (
            <Button
              key="continuar"
              type="button"
              size="lg"
              fullWidth
              icon={FiArrowRight}
              iconPosition="right"
              onClick={goNext}
              disabled={!options}
            >
              Continuar
            </Button>
          ) : (
            <Button key="enviar" type="submit" size="lg" fullWidth loading={loading} icon={FiCheck}>
              Criar minha conta
            </Button>
          )}
        </div>
      </form>

      <p className="mt-8 text-center text-sm text-slate-600 dark:text-slate-400">
        Ja tem conta?{' '}
        <Link to="/login" className="font-semibold text-eco-700 hover:underline dark:text-eco-400">
          Entrar
        </Link>
      </p>
    </AuthLayout>
  )
}
