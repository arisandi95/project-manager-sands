import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { applyTheme, getInitialTheme } from './hooks/useTheme';
import './index.css';

// Terapkan tema sebelum render pertama agar tidak berkedip
applyTheme(getInitialTheme());

// Daftarkan service worker agar aplikasi dapat diinstal dan otomatis diperbarui
if ('serviceWorker' in navigator) {
  registerSW({ immediate: true });
}

createRoot(document.getElementById('root')!).render(<App />);
