export async function checkHealth() {
  const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || ''}/api/health`);
  if (!response.ok) throw new Error('Request failed');
  return response.json();
}
