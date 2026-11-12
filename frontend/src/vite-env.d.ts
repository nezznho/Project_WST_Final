/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Laravel API origin, e.g. http://localhost:8000 */
  readonly VITE_API_URL?: string
  /** "true" to run on Mock Service Worker handlers */
  readonly VITE_USE_MOCKS?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
