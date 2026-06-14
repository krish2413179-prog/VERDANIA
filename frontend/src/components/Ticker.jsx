import React from 'react';
import { useTransactions, shortTime } from '../lib/store';
import { AGENT_LOOKUP } from './AgentIcon';
import { Zap, Coins } from 'lucide-react';

export default function Ticker() {
  const txs = useTransactions(20, 3500);
  if (!txs.length) return null;
  const line = (t) => {
    const from = AGENT_LOOKUP[t.from_agent]?.name || t.from_agent;
    const to   = AGENT_LOOKUP[t.to_agent]?.name   || t.to_agent;
    return `⚡ ${from} → ${to} · ${t.item} · ${t.amount.toFixed(2)} USDC · ${shortTime(t.ts)}`;
  };
  const items = [...txs, ...txs];
  return (
    <div className="absolute bottom-0 left-0 right-0 z-20 bg-[#1a1208] border-t-4 border-[#FFD700] py-2">
      <div className="marquee">
        <div className="marquee-track px-6 font-pixel text-xl text-[#FFD700]">
          {items.map((t, i) => (
            <span key={`tx-${i}-${t.id}`} className="flex items-center gap-2" data-testid={i < 4 ? `ticker-item-${i}` : undefined}>
              <Zap size={14} className="text-[#FFB800]"/>
              <span>{line(t)}</span>
              <Coins size={14} className="text-[#FFB800]"/>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
