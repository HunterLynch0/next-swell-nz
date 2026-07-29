const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim()

export const API_BASE_URL = (
  configuredApiBaseUrl === undefined || configuredApiBaseUrl === ''
    ? 'http://localhost:8080'
    : configuredApiBaseUrl
).replace(/\/+$/, '')
