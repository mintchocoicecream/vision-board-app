import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { SharedBoardPage } from './components/SharedBoardPage';

const sharedBoardMatch = window.location.pathname.match(/^\/board\/([0-9a-f-]{36})\/?$/i);
const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Root element #root was not found.');
}

createRoot(rootElement).render(
  <StrictMode>
    {sharedBoardMatch ? <SharedBoardPage boardId={sharedBoardMatch[1]} /> : <App />}
  </StrictMode>,
);
