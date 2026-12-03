import React, { useState } from 'react';
import { checkHealth } from './services/api.js';
export default function App() {
  const [status, setStatus] = useState('Not checked');
  async function testConnection() {
    setStatus('Checking...');
    try { const data = await checkHealth(); setStatus(data.message); }
    catch { setStatus('Backend unavailable'); }
  }
  return <main><h1>AI Learning Platform</h1><p>Your AI learning adventure starts here.</p><button onClick={testConnection}>Test backend connection</button><p role="status">{status}</p></main>;
}
