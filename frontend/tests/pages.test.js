import { test } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';

test('new pages render with the project JSX runtime before their API requests finish', async () => {
  const server = await createServer({ configFile: false, server: { middlewareMode: true }, appType: 'custom' });
  try {
    const { default: LessonPage } = await server.ssrLoadModule('/src/pages/LessonPage.jsx');
    const { default: CompletionPage } = await server.ssrLoadModule('/src/pages/CompletionPage.jsx');
    const { default: HomePage } = await server.ssrLoadModule('/src/pages/HomePage.jsx');
    const { default: AppHeader } = await server.ssrLoadModule('/src/components/AppHeader.jsx');
    const { default: ChatPage } = await server.ssrLoadModule('/src/pages/ChatPage.jsx');
    const chatMarkup = renderToString(React.createElement(ChatPage));
    assert.match(chatMarkup, /dir="rtl"/);
    assert.match(chatMarkup, /maxLength="4000"/i);
    assert.doesNotMatch(chatMarkup, /وضع تجريبي|رد تجريبي/);
    const homeMarkup = renderToString(React.createElement(HomePage));
    assert.match(homeMarkup, /تعلّم بذكاء/);
    assert.match(homeMarkup, /href="#dashboard"/);
    const headerMarkup = renderToString(React.createElement(AppHeader, { route: 'home', onLogout() {} }));
    assert.match(headerMarkup, /href="#home" aria-current="page"/);
    assert.match(headerMarkup, /href="#dashboard"/);
    assert.match(headerMarkup, /href="#chat"/);
    assert.match(renderToString(React.createElement(LessonPage, { lessonId: '3', navigate() {} })), /جارٍ تحميل الدرس/);
    assert.match(renderToString(React.createElement(CompletionPage, { navigate() {} })), /جارٍ التحقق من تقدّمك/);
  } finally { await server.close(); }
});
