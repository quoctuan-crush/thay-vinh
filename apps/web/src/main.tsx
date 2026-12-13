import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '@fontsource-variable/plus-jakarta-sans'
import './app/style.css'
import './app/views.css'
import './app/responsive.css'
import './app/online.css'
import App from './app/App'
import OnlineApp from './app/OnlineApp'

const client = new QueryClient({
  defaultOptions: {
    queries: { retry: false, refetchOnWindowFocus: false, networkMode: 'always' },
    mutations: { retry: false, networkMode: 'always' },
  },
})
createRoot(document.getElementById('root')!).render(
  location.protocol === 'file:' ? (
    <App />
  ) : (
    <QueryClientProvider client={client}>
      <OnlineApp />
    </QueryClientProvider>
  ),
)
