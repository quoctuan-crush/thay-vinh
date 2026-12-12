import { createRoot } from 'react-dom/client'
import '@fontsource-variable/plus-jakarta-sans'
import './app/style.css'
import './app/views.css'
import './app/responsive.css'
import App from './app/App'

createRoot(document.getElementById('root')!).render(<App />)
