import { createRoot } from 'react-dom/client';
import './styles.css';
import { StoreProvider } from './store';
import { App } from './App';
import { prepareCtf } from './data/ctf';

prepareCtf();

createRoot(document.getElementById('root')!).render(
  <StoreProvider>
    <App />
  </StoreProvider>,
);
