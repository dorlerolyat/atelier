import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { App } from './app/App';
import { collectUnusedAssets } from './platform/assets';

void collectUnusedAssets().catch((err) => console.warn('Cleanup skipped:', err));

const root = document.getElementById('root');
if (!root) throw new Error('Root element missing');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
