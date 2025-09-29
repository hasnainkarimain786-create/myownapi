export const API = import.meta.env.VITE_API || 'http://localhost:3001';
export async function getKlines({ symbol, interval='1m', market='spot', limit=300 }) {
  const base = market==='futures' ? '/fapi/v1/klines' : '/api/v3/klines';
  const url = `${API}${base}?symbol=${symbol}&interval=${interval}&limit=${limit}`;
  const res = await fetch(url); return res.json();
}
export async function getDepth({ symbol, market='spot', limit=50 }) {
  const base = market==='futures' ? '/fapi/v1/depth' : '/api/v3/depth';
  const url = `${API}${base}?symbol=${symbol}&limit=${limit}`;
  const res = await fetch(url); return res.json();
}
export async function getManipulation(){ const res = await fetch(`${API}/admin/manipulation`); return res.json(); }
