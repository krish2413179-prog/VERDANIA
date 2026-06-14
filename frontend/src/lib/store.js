import { useEffect, useState, useCallback } from 'react';
import { api } from './api';

// Lightweight polling hooks
export function useAgents(intervalMs = 4000) {
  const [agents, setAgents] = useState([]);
  useEffect(() => {
    let alive = true;
    const tick = async () => { try { const a = await api.agents(); if (alive) setAgents(a); } catch {} };
    tick();
    const t = setInterval(tick, intervalMs);
    return () => { alive = false; clearInterval(t); };
  }, [intervalMs]);
  return agents;
}

export function useTransactions(limit = 30, intervalMs = 3500) {
  const [txs, setTxs] = useState([]);
  useEffect(() => {
    let alive = true;
    const tick = async () => { try { const t = await api.transactions(limit); if (alive) setTxs(t); } catch {} };
    tick();
    const t = setInterval(tick, intervalMs);
    return () => { alive = false; clearInterval(t); };
  }, [limit, intervalMs]);
  return txs;
}

export function useMessages(limit = 18, intervalMs = 3500) {
  const [msgs, setMsgs] = useState([]);
  useEffect(() => {
    let alive = true;
    const tick = async () => { try { const m = await api.messages(limit); if (alive) setMsgs(m); } catch {} };
    tick();
    const t = setInterval(tick, intervalMs);
    return () => { alive = false; clearInterval(t); };
  }, [limit, intervalMs]);
  return msgs;
}

export function usePlayer(intervalMs = 3000) {
  const [p, setP] = useState(null);
  const refresh = useCallback(async () => { try { setP(await api.player()); } catch {} }, []);
  useEffect(() => {
    refresh();
    const t = setInterval(refresh, intervalMs);
    return () => clearInterval(t);
  }, [refresh, intervalMs]);
  return [p, refresh];
}

export function shortHash(h) { if (!h) return ''; return h.slice(0, 6) + '…' + h.slice(-4); }
export function shortTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const diff = Math.floor((Date.now() - d.getTime()) / 1000);
  if (diff < 5) return 'now';
  if (diff < 60) return diff + 's ago';
  if (diff < 3600) return Math.floor(diff/60) + 'm ago';
  return Math.floor(diff/3600) + 'h ago';
}
