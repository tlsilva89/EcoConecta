/**
 * Centraliza toda a configuracao de ambiente da aplicacao.
 *
 * Diretriz do projeto: NAO usar arquivos .env locais. Qualquer endereco de
 * backend ou parametro global entra aqui e e importado pelos services.
 */
export const environment = {
  /** URL base da API .NET. Ajuste aqui ao publicar em outro host. */
  API_BASE_URL: 'http://localhost:5164/api',

  /** Chaves usadas no armazenamento local do navegador. */
  STORAGE_KEYS: {
    token: '@ecoconecta:token',
    user: '@ecoconecta:user',
    theme: '@ecoconecta:theme',
  },

  /** Timeout das chamadas HTTP, em milissegundos. */
  REQUEST_TIMEOUT: 20000,

  /** Intervalo de atualizacao do sino de notificacoes, em milissegundos. */
  NOTIFICATION_POLL_INTERVAL: 60000,

  /** Limite de upload da foto de perfil (a imagem trafega como data URI). */
  MAX_PHOTO_SIZE_BYTES: 400 * 1024,

  APP_NAME: 'EcoConecta',
  APP_TAGLINE: 'A reciclagem que passa na sua porta',
} as const

export const { API_BASE_URL } = environment
