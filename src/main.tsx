import ReactDOM from 'react-dom/client';
import App from './App';
import './styles.css';
import { DemoProvider } from './state/demoStore';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <DemoProvider>
    <App />
  </DemoProvider>
);
