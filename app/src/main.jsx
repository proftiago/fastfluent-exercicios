import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import * as Sentry from '@sentry/react'
import './index.css'
import App from './App.jsx'

Sentry.init({
  dsn: 'https://0af9051cbd7aba025f68d554560aee0f@o4511869989552128.ingest.us.sentry.io/4511870011506688',
  environment: import.meta.env.MODE,
})

// Quando sai versão nova do app: o service worker novo assume na hora
// (skipWaiting/clientsClaim no vite.config) e a página recarrega uma vez.
// Também procura atualização sempre que o aluno volta para o app.
if ('serviceWorker' in navigator && !import.meta.env.DEV) {
  const tinhaControle = !!navigator.serviceWorker.controller
  let recarregou = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!tinhaControle || recarregou) return
    recarregou = true
    window.location.reload()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') navigator.serviceWorker.getRegistration().then((r) => r?.update()).catch(() => {})
  })
}

const root = createRoot(document.getElementById('root'))
const preview = import.meta.env.DEV && new URLSearchParams(location.search).get('preview')

if (preview) {
  import('./dev/PreviewTemas').then(({ PreviewTemas }) => root.render(<PreviewTemas tema={preview} />))
} else {
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
