import { useEffect, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { FiLock, FiPhone, FiSave, FiShield, FiUser, FiUsers } from 'react-icons/fi'
import type { Address, AuthOptions, VehicleType } from '@/core/models'
import { authService } from '@/core/services/authService'
import { userService } from '@/core/services/userService'
import { getErrorMessage } from '@/core/services/httpClient'
import { useAuth } from '@/core/shared/AuthContext'
import { formatDate, isValidPlate, maskPhone, maskPlate, roleLabels } from '@/core/shared/formatters'
import { PageHeader } from '@/core/components/PageHeader'
import { Button } from '@/core/components/Button'
import { Input, PasswordInput, Select, Textarea } from '@/core/components/Input'
import { PhotoUpload } from '@/core/components/PhotoUpload'
import { Avatar } from '@/core/components/Avatar'
import { AddressFields, validateAddress, type AddressErrors } from '@/core/components/AddressFields'
import { Badge, StarRating } from '@/core/components/Feedback'

export function PerfilPage() {
  const { user, setUser } = useAuth()
  const [options, setOptions] = useState<AuthOptions | null>(null)

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState<Address | null>(null)
  const [photoUrl, setPhotoUrl] = useState<string | undefined>()
  const [vehicleType, setVehicleType] = useState<VehicleType | ''>('')
  const [vehiclePlate, setVehiclePlate] = useState('')
  const [cooperativeName, setCooperativeName] = useState('')
  const [bio, setBio] = useState('')

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [addressErrors, setAddressErrors] = useState<AddressErrors>({})
  const [saving, setSaving] = useState(false)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [changingPassword, setChangingPassword] = useState(false)

  useEffect(() => {
    authService.getOptions().then(setOptions).catch(() => setOptions(null))
  }, [])

  // Preenche o formulario assim que o usuario do contexto estiver disponivel.
  useEffect(() => {
    if (!user) return
    setName(user.name)
    setPhone(user.phone ?? '')
    setAddress({ ...user.address, complement: user.address.complement ?? '' })
    setPhotoUrl(user.photoUrl ?? undefined)
    setVehicleType(user.vehicleType ?? '')
    setVehiclePlate(user.vehiclePlate ?? '')
    setCooperativeName(user.cooperativeName ?? '')
    setBio(user.bio ?? '')
  }, [user])

  if (!user || !address) return null

  const isColetor = user.role === 'Coletor'
  const requiresPlate = options?.vehicleTypes.find((v) => v.value === vehicleType)?.requiresPlate ?? false

  const handleSave = async (event: FormEvent) => {
    event.preventDefault()

    const next: Record<string, string> = {}
    if (name.trim().length < 3) next.name = 'Informe seu nome completo.'
    if (phone && phone.replace(/\D/g, '').length < 10) next.phone = 'Telefone incompleto.'

    if (isColetor) {
      if (!photoUrl) next.photoUrl = 'A foto e obrigatoria para coletores.'
      if (!vehicleType) next.vehicleType = 'Informe como voce faz a coleta.'
      if (requiresPlate && !isValidPlate(vehiclePlate)) next.vehiclePlate = 'Placa invalida (ABC1D23).'
    }

    const nextAddressErrors = validateAddress(address)

    setErrors(next)
    setAddressErrors(nextAddressErrors)

    if (Object.keys(next).length > 0 || Object.keys(nextAddressErrors).length > 0) {
      toast.error('Revise os campos destacados.')
      return
    }

    setSaving(true)
    try {
      const updated = await userService.updateProfile({
        name: name.trim(),
        phone: phone || undefined,
        address,
        photoUrl,
        // O documento chega mascarado da API; nao reenviamos para nao sobrescrever.
        documentNumber: undefined,
        vehicleType: isColetor ? vehicleType : undefined,
        vehiclePlate: isColetor && requiresPlate ? vehiclePlate : undefined,
        cooperativeName: cooperativeName || undefined,
        bio: bio || undefined,
      })

      setUser(updated)
      toast.success('Perfil atualizado.')
    } catch (error) {
      toast.error(getErrorMessage(error, 'Nao foi possivel salvar o perfil.'))
    } finally {
      setSaving(false)
    }
  }

  const handleChangePassword = async (event: FormEvent) => {
    event.preventDefault()

    if (newPassword.length < 8) {
      toast.error('A nova senha deve ter ao menos 8 caracteres.')
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error('As senhas nao conferem.')
      return
    }

    setChangingPassword(true)
    try {
      await authService.changePassword({ currentPassword, newPassword, confirmPassword })
      toast.success('Senha alterada com sucesso.')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (error) {
      toast.error(getErrorMessage(error, 'Nao foi possivel alterar a senha.'))
    } finally {
      setChangingPassword(false)
    }
  }

  return (
    <>
      <PageHeader title="Meu perfil" description="Mantenha seus dados atualizados para agilizar as coletas." />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <form onSubmit={handleSave} noValidate className="card space-y-5">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Dados pessoais</h2>

            <PhotoUpload
              name={name}
              value={photoUrl}
              onChange={setPhotoUrl}
              required={isColetor}
              error={errors.photoUrl}
              hint={isColetor ? 'Obrigatoria: e a foto que o morador ve antes da coleta.' : 'Opcional.'}
            />

            <Input
              label="Nome completo"
              icon={FiUser}
              value={name}
              onChange={(e) => setName(e.target.value)}
              error={errors.name}
              required
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="E-mail" value={user.email} disabled hint="O e-mail nao pode ser alterado." />
              <Input
                label="Telefone"
                icon={FiPhone}
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(maskPhone(e.target.value))}
                error={errors.phone}
              />
            </div>

            <AddressFields
              value={address}
              onChange={setAddress}
              errors={addressErrors}
              legend={isColetor ? 'Regiao de atuacao' : 'Endereco padrao de coleta'}
            />

            {isColetor && (
              <fieldset className="space-y-4 rounded-2xl border border-eco-200 bg-eco-50/50 p-4 dark:border-eco-900 dark:bg-eco-950/30">
                <legend className="flex items-center gap-1.5 px-2 text-sm font-semibold text-eco-800 dark:text-eco-300">
                  <FiShield className="size-4" aria-hidden />
                  Dados de confianca
                </legend>

                <div className="grid gap-4 sm:grid-cols-2">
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
                </div>

                <Input
                  label="Cooperativa"
                  icon={FiUsers}
                  placeholder="Nome da cooperativa (opcional)"
                  value={cooperativeName}
                  onChange={(e) => setCooperativeName(e.target.value)}
                />

                <Textarea
                  label="Apresentacao"
                  maxLength={500}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  hint={`${bio.length}/500 caracteres`}
                />

                <p className="rounded-xl bg-white/70 p-3 text-xs leading-relaxed text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
                  Documento cadastrado: <span className="font-mono">{user.documentNumber ?? 'nao informado'}</span>.
                  Por seguranca, ele so pode ser alterado pela equipe do projeto.
                </p>
              </fieldset>
            )}

            <Button type="submit" size="lg" loading={saving} icon={FiSave}>
              Salvar alteracoes
            </Button>
          </form>

          <form onSubmit={handleChangePassword} className="card space-y-4">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <FiLock className="size-4 text-slate-400" aria-hidden />
              Alterar senha
            </h2>

            <PasswordInput
              label="Senha atual"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <PasswordInput
                label="Nova senha"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
              <PasswordInput
                label="Confirmar nova senha"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            <Button type="submit" variant="outline" loading={changingPassword} icon={FiLock}>
              Alterar senha
            </Button>
          </form>
        </div>

        <aside className="space-y-6">
          <section className="card text-center">
            <div className="mx-auto w-fit">
              <Avatar name={user.name} photoUrl={photoUrl} size="xl" verified={user.isVerified} />
            </div>

            <h2 className="mt-3 font-bold text-slate-900 dark:text-white">{user.name}</h2>
            <Badge tone={isColetor ? 'eco' : user.role === 'Residente' ? 'blue' : 'purple'} className="mt-2">
              {roleLabels[user.role]}
            </Badge>

            {isColetor && (
              <div className="mt-3 flex justify-center">
                <StarRating value={user.ratingAverage} count={user.ratingCount} />
              </div>
            )}

            <dl className="mt-5 space-y-2 border-t border-sand-200 pt-4 text-left text-sm dark:border-slate-800">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Membro desde</dt>
                <dd className="font-medium text-slate-800 dark:text-slate-200">{formatDate(user.createdAt)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Pergunta secreta</dt>
                <dd className="max-w-[60%] text-right text-xs text-slate-600 dark:text-slate-400">
                  {user.secretQuestion}
                </dd>
              </div>
            </dl>
          </section>

          {isColetor && (
            <section
              className={
                user.isVerified
                  ? 'rounded-2xl border border-eco-200 bg-eco-50 p-5 dark:border-eco-900 dark:bg-eco-950/40'
                  : 'rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-900 dark:bg-amber-950/40'
              }
            >
              <h2
                className={
                  user.isVerified
                    ? 'flex items-center gap-2 font-semibold text-eco-900 dark:text-eco-200'
                    : 'flex items-center gap-2 font-semibold text-amber-900 dark:text-amber-200'
                }
              >
                <FiShield className="size-4" aria-hidden />
                {user.isVerified ? 'Cadastro verificado' : 'Verificacao pendente'}
              </h2>
              <p
                className={
                  user.isVerified
                    ? 'mt-1.5 text-sm leading-relaxed text-eco-800 dark:text-eco-300'
                    : 'mt-1.5 text-sm leading-relaxed text-amber-800 dark:text-amber-300'
                }
              >
                {user.isVerified
                  ? 'Seus dados foram conferidos pela equipe. O selo aparece para os moradores em toda coleta que voce aceitar.'
                  : 'A equipe ainda vai conferir sua foto, documento e veiculo. Ate la voce ja pode aceitar coletas normalmente.'}
              </p>
            </section>
          )}
        </aside>
      </div>
    </>
  )
}
