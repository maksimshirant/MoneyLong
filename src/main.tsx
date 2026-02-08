import React from 'react';
import ReactDOM from 'react-dom/client';
import { ConfigProvider, theme } from 'antd';
import ruRU from 'antd/locale/ru_RU';
import dayjs from 'dayjs';
import 'dayjs/locale/ru';
import App from './App';
import './index.css';

dayjs.locale('ru');

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ConfigProvider
      locale={ruRU}
      theme={{
        algorithm: theme.darkAlgorithm,
        token: {
          colorBgBase: '#0b0d10',
          colorBgContainer: '#171b21',
          colorBgElevated: '#1f242b',
          colorBorder: '#2c323b',
          colorText: '#f5f7fa',
          colorTextSecondary: '#a9b0bb',
          colorPrimary: '#e1a326',
          colorError: '#cf5c5c',
          colorSuccess: '#49a874',
          borderRadius: 12,
          borderRadiusLG: 16,
          borderRadiusSM: 8,
          controlHeight: 48,
          controlHeightLG: 56,
          controlOutline: 'rgba(225, 163, 38, 0.3)',
          controlOutlineWidth: 3,
          boxShadow: '0 10px 30px rgba(0, 0, 0, 0.45)',
          fontFamily: "Inter, 'SF Pro Display', 'Segoe UI', sans-serif",
        },
      }}
    >
      <App />
    </ConfigProvider>
  </React.StrictMode>
);
