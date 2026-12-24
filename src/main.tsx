import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import '@fontsource-variable/crimson-pro';
import '@fontsource-variable/nunito-sans';
import App from './App';
import './styles/tokens.css';
import './styles/components.css';
import './styles/layout.css';
import './styles/sanctuary.css';
import './styles/quests.css';
import './styles/editor.css';
import './styles/library.css';
import './styles/archives.css';
import './styles/calendar.css';

// HashRouter: deep links and refreshes work on GitHub Pages without server rewrites.
createRoot(document.getElementById('root')!).render(
  <StrictMode><HashRouter><App /></HashRouter></StrictMode>,
);
