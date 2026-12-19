import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import App from './App';
import './styles.css';

/* Ant Design follows the same tokens as styles.css, so forms and tables match the rest of the UI. */
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <ConfigProvider
        theme={{
          token: {
            colorPrimary: '#2b5bff',
            colorSuccess: '#12805c',
            colorWarning: '#b25e09',
            colorError: '#c8322b',
            colorLink: '#1f48e0',
            colorBorder: '#d4d9e6',
            colorBorderSecondary: '#e3e7f0',
            colorText: '#0b1437',
            colorTextSecondary: '#525d78',
            colorTextPlaceholder: '#8f97ad',
            borderRadius: 8,
            controlHeightLG: 44,
            fontSize: 14,
            fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
          },
          components: {
            Input: {
              activeShadow: '0 0 0 3px rgba(43,91,255,0.16)',
              hoverBorderColor: '#b3bbd0',
              activeBorderColor: '#2b5bff',
            },
            Form: { labelColor: '#283152', labelFontSize: 13, verticalLabelPadding: '0 0 6px' },
            Table: {
              headerBg: '#f3f5fa',
              headerColor: '#525d78',
              rowHoverBg: '#f7f8fc',
              borderColor: '#e8ebf4',
              cellPaddingBlock: 14,
              cellPaddingInline: 20,
            },
            Message: { contentPadding: '10px 14px' },
          },
        }}
      >
        <App />
      </ConfigProvider>
    </BrowserRouter>
  </React.StrictMode>
);
