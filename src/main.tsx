import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { registerSW } from 'virtual:pwa-register';
import 'bootstrap/dist/css/bootstrap.min.css';
import './masonry-material-style.css';
import { App } from './App';
import { MasonryMaterialTauriApp } from './MasonryMaterialTauriApp';
import { MASONRY_MATERIAL_TAURI_MODE } from './modules/masonry-material-defaults';
import { store } from './store';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      {MASONRY_MATERIAL_TAURI_MODE ? <MasonryMaterialTauriApp /> : <App />}
    </Provider>
  </StrictMode>,
);

if (!MASONRY_MATERIAL_TAURI_MODE && 'serviceWorker' in navigator) {
  registerSW();
}
