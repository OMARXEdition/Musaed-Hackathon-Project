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
    assert.match(renderToString(React.createElement(LessonPage, { lessonId: '3', navigate() {} })), /جارٍ تحميل الدرس/);
    assert.match(renderToString(React.createElement(CompletionPage, { navigate() {} })), /جارٍ التحقق من تقدّمك/);
  } finally { await server.close(); }
});
