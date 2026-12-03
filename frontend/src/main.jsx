import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import ChatPage from './pages/ChatPage.jsx';
import './index.css';

const isChat = /^\/chat\/?$/.test(window.location.pathname);

if (isChat) {
  document.title = 'سند | محادثة تعليمية';
  const viewport = document.querySelector('meta[name="viewport"]');
  if (viewport) viewport.content += ', interactive-widget=resizes-content';
}

createRoot(document.getElementById('root')).render(isChat ? <ChatPage /> : <App />);
