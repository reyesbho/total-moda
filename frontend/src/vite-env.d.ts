/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string
  readonly VITE_STORE_WHATSAPP?: string
  readonly VITE_STORE_ADDRESS?: string
  readonly VITE_STORE_HOURS?: string
  readonly VITE_STORE_MAPS_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
