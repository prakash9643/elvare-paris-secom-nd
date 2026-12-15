import { createRoot } from 'react-dom/client';
import { App } from './App';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('React root element #root was not found.');
}

const stylesheet = document.createElement('link');
stylesheet.rel = 'stylesheet';
stylesheet.href = '/styles.css';
document.head.appendChild(stylesheet);

createRoot(rootElement).render(<App />);
