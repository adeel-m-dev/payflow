import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import App from './App';
import './styles.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <ConfigProvider
        theme={{
          token: {
            colorPrimary: '#0c0d10',
            colorSuccess: '#0e9f6e',
            colorLink: '#067a54',
            colorBorder: '#e7e7e4',
            colorText: '#0c0d10',
            colorTextSecondary: '#6b6f7a',
            borderRadius: 10,
            controlHeightLG: 44,
            fontSize: 14,
            fontFamily: "'Geist', -apple-system, BlinkMacSystemFont, sans-serif",
          },
          components: {
            Input: { activeShadow: '0 0 0 3px rgba(12,13,16,0.06)', hoverBorderColor: '#c9c9c5' },
            Table: { headerBg: '#fcfcfb', rowHoverBg: '#fafaf9' },
          },
        }}
      >
        <App />
      </ConfigProvider>
    </BrowserRouter>
  </React.StrictMode>
);
