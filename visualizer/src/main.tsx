import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles.css';
import { palette } from './theme';

// Hand the palette to the style sheet, so it holds no colours of its own.
for (const [name, value] of Object.entries(palette)) {
  document.documentElement.style.setProperty(`--c-${name}`, value);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
