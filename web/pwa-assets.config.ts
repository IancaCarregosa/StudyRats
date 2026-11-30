import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// Gera os ícones do app a partir de UMA imagem: public/icon-source.png
// (quadrada, de preferência 1024x1024). Fundo transparente fica sobre o roxo da marca.
const BRAND = '#7546F6'

export default defineConfig({
  preset: {
    transparent: {
      ...minimal2023Preset.transparent,
      padding: 0.1,
      resizeOptions: { background: BRAND, fit: 'contain' },
    },
    maskable: {
      ...minimal2023Preset.maskable,
      padding: 0.25,
      resizeOptions: { background: BRAND, fit: 'contain' },
    },
    apple: {
      ...minimal2023Preset.apple,
      padding: 0.1,
      resizeOptions: { background: BRAND, fit: 'contain' },
    },
  },
  images: ['public/icon-source.png'],
})