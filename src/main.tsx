import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import {AppErrorBoundary} from './components/AppErrorBoundary';
import './index.css';

// Recover automatically once if a stale cached HTML tries to load an old hashed chunk after a new deploy
window.addEventListener('vite:preloadError', () => {
  try {
    if (!sessionStorage.getItem('vite_preload_reloaded')) {
      sessionStorage.setItem('vite_preload_reloaded', '1');
      window.location.reload();
    }
  } catch {
    window.location.reload();
  }
});

registerSW({
  immediate: true,
  onRegisteredSW(_swUrl, registration) {
    if (registration) {
      // Check for updated deployments whenever the user reopens the app
      registration.update().catch(() => {});
    }
  },
});

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
