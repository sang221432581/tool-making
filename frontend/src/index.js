import React from 'react';
import ReactDOM from 'react-dom/client';
import './App.css';
import App from './App';

// 1. Tìm đến thẻ div có id là 'root' trong file public/index.html
const rootElement = document.getElementById('root');
const root = ReactDOM.createRoot(rootElement);

// 2. Render (vẽ) component App chính của bạn vào bên trong thẻ div đó
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);