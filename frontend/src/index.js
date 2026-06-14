import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import { Toaster } from 'sonner';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
    <Toaster theme="dark" position="top-right" toastOptions={{
      style: { background: '#1a2238', color: '#fff', border: '2px solid #FFD700', fontFamily: 'VT323, monospace' }
    }}/>
  </React.StrictMode>
);
