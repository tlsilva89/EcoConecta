import { useEffect, useRef, useState } from 'react'
import { FiHash, FiMapPin, FiSearch } from 'react-icons/fi'
import { toast } from 'sonner'
import type { Address } from '@/core/models'
import { Input } from './Input'
import { maskZipCode, onlyDigits } from '@/core/shared/formatters'

export type AddressErrors = Partial<Record<keyof Address, string>>

/**
 * Bloco de endereco reutilizado no cadastro, no perfil e no agendamento.
 * O CEP dispara a busca no ViaCEP e preenche o resto: digitar o endereco
 * completo no celular era justamente uma das barreiras citadas na pesquisa.
 */
export function AddressFields({
  value,
  onChange,
  errors = {},
  legend = 'Endereco',
  description,
}: {
  value: Address
  onChange: (address: Address) => void
  errors?: AddressErrors
  legend?: string
  description?: string
}) {
  const [lookingUp, setLookingUp] = useState(false)

  // A resposta do ViaCEP chega depois de o usuario ja ter digitado outros campos.
  // Sem esta referencia o merge usaria o endereco congelado no momento do fetch e
  // apagaria o que foi preenchido nesse intervalo.
  const latestValue = useRef(value)
  useEffect(() => {
    latestValue.current = value
  }, [value])

  const update = (patch: Partial<Address>) => onChange({ ...latestValue.current, ...patch })

  const lookupZipCode = async (zip: string) => {
    const digits = onlyDigits(zip)
    if (digits.length !== 8) return

    setLookingUp(true)
    try {
      const response = await fetch(`https://viacep.com.br/ws/${digits}/json/`)
      const data = await response.json()

      if (data.erro) {
        toast.warning('CEP nao encontrado. Preencha o endereco manualmente.')
        return
      }

      // Numero e complemento nunca vem do CEP: o merge parte do valor mais
      // recente para nao apagar o que foi digitado enquanto a busca acontecia.
      const current = latestValue.current
      update({
        zipCode: maskZipCode(digits),
        street: data.logradouro || current.street,
        neighborhood: data.bairro || current.neighborhood,
        city: data.localidade || current.city,
        state: data.uf || current.state,
      })
      toast.success('Endereco preenchido pelo CEP.')
    } catch {
      // Sem internet ou ViaCEP fora do ar: o preenchimento manual continua valendo.
      toast.warning('Nao foi possivel consultar o CEP. Preencha manualmente.')
    } finally {
      setLookingUp(false)
    }
  }

  return (
    <fieldset className="rounded-2xl border border-sand-200 p-4 dark:border-slate-800">
      <legend className="px-2 text-sm font-semibold text-slate-800 dark:text-slate-200">{legend}</legend>

      {description && <p className="mb-4 px-1 text-xs text-slate-500 dark:text-slate-400">{description}</p>}

      <div className="grid gap-4 sm:grid-cols-6">
        <div className="sm:col-span-2">
          <Input
            label="CEP"
            icon={FiSearch}
            inputMode="numeric"
            autoComplete="postal-code"
            placeholder="00000-000"
            value={value.zipCode}
            onChange={(e) => {
              const masked = maskZipCode(e.target.value)
              update({ zipCode: masked })
              if (onlyDigits(masked).length === 8) void lookupZipCode(masked)
            }}
            error={errors.zipCode}
            hint={lookingUp ? 'Buscando endereco...' : 'Preenchemos o resto para voce'}
            required
          />
        </div>

        <div className="sm:col-span-4">
          <Input
            label="Rua"
            icon={FiMapPin}
            autoComplete="address-line1"
            placeholder="Rua, avenida ou travessa"
            value={value.street}
            onChange={(e) => update({ street: e.target.value })}
            error={errors.street}
            required
          />
        </div>

        <div className="sm:col-span-2">
          <Input
            label="Numero"
            icon={FiHash}
            placeholder="123"
            value={value.number}
            onChange={(e) => update({ number: e.target.value })}
            error={errors.number}
            required
          />
        </div>

        <div className="sm:col-span-4">
          <Input
            label="Complemento"
            placeholder="Apto, bloco, referencia (opcional)"
            value={value.complement ?? ''}
            onChange={(e) => update({ complement: e.target.value })}
          />
        </div>

        <div className="sm:col-span-3">
          <Input
            label="Bairro"
            placeholder="Seu bairro"
            value={value.neighborhood}
            onChange={(e) => update({ neighborhood: e.target.value })}
            error={errors.neighborhood}
            required
          />
        </div>

        <div className="sm:col-span-2">
          <Input
            label="Cidade"
            placeholder="Sua cidade"
            value={value.city}
            onChange={(e) => update({ city: e.target.value })}
            error={errors.city}
            required
          />
        </div>

        <div className="sm:col-span-1">
          <Input
            label="UF"
            placeholder="SP"
            maxLength={2}
            value={value.state ?? ''}
            onChange={(e) => update({ state: e.target.value.toUpperCase().replace(/[^A-Z]/g, '') })}
            error={errors.state}
          />
        </div>
      </div>
    </fieldset>
  )
}

export const emptyAddress: Address = {
  street: '',
  number: '',
  complement: '',
  neighborhood: '',
  zipCode: '',
  city: '',
  state: '',
}

/** Validacao compartilhada por todas as telas que usam o bloco de endereco. */
export function validateAddress(address: Address): AddressErrors {
  const errors: AddressErrors = {}

  if (!address.zipCode.trim()) errors.zipCode = 'Informe o CEP.'
  else if (onlyDigits(address.zipCode).length !== 8) errors.zipCode = 'CEP deve ter 8 digitos.'

  if (!address.street.trim()) errors.street = 'Informe a rua.'
  if (!address.number.trim()) errors.number = 'Informe o numero.'
  if (!address.neighborhood.trim()) errors.neighborhood = 'Informe o bairro.'
  if (!address.city.trim()) errors.city = 'Informe a cidade.'
  if (address.state && address.state.length !== 2) errors.state = 'Use a sigla (ex: SP).'

  return errors
}
