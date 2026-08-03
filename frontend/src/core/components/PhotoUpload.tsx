import { useRef, useState } from 'react'
import { FiCamera, FiTrash2 } from 'react-icons/fi'
import { toast } from 'sonner'
import { environment } from '@/core/config/environment'
import { Avatar } from './Avatar'

/**
 * Envio da foto de perfil. Nesta fase nao ha storage de arquivos: a imagem e
 * redimensionada no proprio navegador e enviada como data URI, o que mantem o
 * backend sem dependencia externa e ainda assim atende ao requisito de foto
 * obrigatoria para coletores levantado na pesquisa.
 */
const MAX_DIMENSION = 320

export function PhotoUpload({
  name,
  value,
  onChange,
  required = false,
  hint,
  error,
}: {
  name: string
  value?: string | null
  onChange: (dataUrl: string | undefined) => void
  required?: boolean
  hint?: string
  error?: string
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [processing, setProcessing] = useState(false)

  const handleFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Selecione um arquivo de imagem.')
      return
    }

    setProcessing(true)
    try {
      const dataUrl = await resizeImage(file)

      if (dataUrl.length > environment.MAX_PHOTO_SIZE_BYTES) {
        toast.error('A imagem ficou grande demais. Tente uma foto mais simples.')
        return
      }

      onChange(dataUrl)
    } catch {
      toast.error('Nao foi possivel processar a imagem.')
    } finally {
      setProcessing(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div>
      <span className="label">
        Foto de perfil
        {required && <span className="ml-0.5 text-red-500" aria-hidden>*</span>}
      </span>

      <div className="flex items-center gap-4">
        <Avatar name={name || '?'} photoUrl={value} size="xl" />

        <div className="space-y-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) void handleFile(file)
            }}
          />

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={processing}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-sand-200 bg-white px-3.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-sand-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <FiCamera className="size-4" aria-hidden />
            {processing ? 'Processando...' : value ? 'Trocar foto' : 'Escolher foto'}
          </button>

          {value && (
            <button
              type="button"
              onClick={() => onChange(undefined)}
              className="ml-2 inline-flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 dark:hover:bg-red-950"
            >
              <FiTrash2 className="size-4" aria-hidden />
              Remover
            </button>
          )}
        </div>
      </div>

      {error ? (
        <p role="alert" className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{error}</p>
      ) : hint ? (
        <p className="hint">{hint}</p>
      ) : null}
    </div>
  )
}

/** Redimensiona e recorta a imagem em um quadrado, saindo em JPEG comprimido. */
function resizeImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onerror = () => reject(new Error('Falha ao ler o arquivo.'))
    reader.onload = () => {
      const image = new Image()
      image.onerror = () => reject(new Error('Arquivo de imagem invalido.'))
      image.onload = () => {
        const side = Math.min(image.width, image.height)
        const canvas = document.createElement('canvas')
        canvas.width = MAX_DIMENSION
        canvas.height = MAX_DIMENSION

        const context = canvas.getContext('2d')
        if (!context) {
          reject(new Error('Canvas indisponivel.'))
          return
        }

        context.drawImage(
          image,
          (image.width - side) / 2,
          (image.height - side) / 2,
          side,
          side,
          0,
          0,
          MAX_DIMENSION,
          MAX_DIMENSION,
        )

        resolve(canvas.toDataURL('image/jpeg', 0.8))
      }
      image.src = reader.result as string
    }

    reader.readAsDataURL(file)
  })
}
