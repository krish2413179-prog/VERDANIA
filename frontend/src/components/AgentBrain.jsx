import React, { useEffect, useRef } from 'react';
import { useMessages, useTransactions, shortHash, shortTime } from '../lib/store';
import { AGENT_LOOKUP } from './AgentIcon';
import AgentIcon from './AgentIcon';
import { Brain, Sparkles, Coins, ExternalLink } from 'lucide-react';
import { ARBISCAN } from '../lib/api';

/**
 * Parchment-styled right panel showing live A2A messages and x402 payments.
 * thoughts: optional list of strings to render as the "Thinking..." sequence at top.
 */
export default function AgentBrain({ title = 'AGENT BRAIN · LIVE FEED', focusAgent = null, thoughts = [] }) {
  const msgs = useMessages(20, 3500);
  const txs = useTransactions(20, 3500);
  const feedRef = useRef(null);

  // Merge and sort by ts ascending
  const merged = [
    ...msgs.map(m => ({ kind: 'msg', ts: m.ts, ...m })),
    ...txs.map(t => ({ kind: 'tx', ts: t.ts, ...t })),
  ].sort((a,b) => new Date(a.ts) - new Date(b.ts));

  // Optionally filter by agent
  const filtered = focusAgent
    ? merged.filter(e => e.from_agent === focusAgent || e.to_agent === focusAgent)
    : merged;

  useEffect(() => {
    if (feedRef.current) feedRef.current.scrollTop = feedRef.current.scrollHeight;
  }, [filtered.length]);

  return (
    <div className="parchment h-full flex flex-col" data-testid="agent-brain-panel">
      {/* Header */}
      <div className="px-5 pt-5 pb-3 border-b-2 border-dashed border-[rgba(90,60,20,0.35)]">
        <div className="flex items-center gap-2 font-press text-[10px] text-[#1A1A1A]">
          <Brain size={14} />
          <span>{title}</span>
        </div>
        <div className="font-pixel text-base text-[#5C5042] mt-1 italic">
          a ledger of whispers between agents…
        </div>
      </div>

      {/* Thinking thoughts */}
      {thoughts.length > 0 && (
        <div className="px-5 py-3 border-b border-dashed border-[rgba(90,60,20,0.25)]">
          <div className="font-press text-[9px] text-[#5C5042] mb-2">CURRENT THOUGHT</div>
          <ul className="space-y-1 font-pixel text-lg text-[#1A1A1A]">
            {thoughts.map((t, i) => (
              <li key={i} className="flex items-start gap-2">
                <Sparkles size={12} className="mt-1 text-[#C8A12C]"/>
                <span className={i === thoughts.length - 1 ? 'cursor' : ''}>{t}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* A2A feed */}
      <div ref={feedRef} className="flex-1 overflow-y-auto parchment-scroll px-5 py-3 space-y-2">
        {filtered.slice(-50).map((e, i) => e.kind === 'msg' ? (
          <MsgRow key={`m-${e.id}`} m={e} />
        ) : (
          <TxRow key={`t-${e.id}`} t={e} index={i} />
        ))}
        {filtered.length === 0 && (
          <div className="font-lore italic text-[#5C5042] text-center mt-8">silence… the agents stir.</div>
        )}
      </div>
    </div>
  );
}

function MsgRow({ m }) {
  const from = AGENT_LOOKUP[m.from_agent] || { name: m.from_agent, icon: 'User', color: '#5C5042' };
  const to   = AGENT_LOOKUP[m.to_agent]   || { name: m.to_agent,   icon: 'User', color: '#5C5042' };
  return (
    <div className="font-pixel text-lg leading-snug">
      <div className="flex items-center gap-1.5 text-[#5C5042] text-sm">
        <AgentIcon name={from.icon} size={12} className="" />
        <span className="font-semibold" style={{ color: from.color }}>{from.name}</span>
        <span>→</span>
        <AgentIcon name={to.icon} size={12} className="" />
        <span className="font-semibold" style={{ color: to.color }}>{to.name}</span>
        <span className="ml-auto text-xs opacity-60">{shortTime(m.ts)}</span>
      </div>
      <div className="pl-4 border-l-2 border-[rgba(90,60,20,0.3)] text-[#1A1A1A] italic">
        &ldquo;{m.content}&rdquo;
      </div>
    </div>
  );
}

function TxRow({ t, index }) {
  const from = AGENT_LOOKUP[t.from_agent] || { name: t.from_agent };
  const to   = AGENT_LOOKUP[t.to_agent]   || { name: t.to_agent };
  // Trigger coin-flash class only for fresh ones
  const isFresh = (Date.now() - new Date(t.ts).getTime()) < 4000;
  return (
    <div
      data-testid={index < 5 ? `tx-row-${index}` : undefined}
      className={`rounded border-2 border-[#C8A12C] bg-[#fff4c1] px-3 py-2 ${isFresh ? 'coin-flash' : ''}`}
    >
      <div className="flex items-center gap-2 font-press text-[9px] text-[#7a5a00]">
        <Coins size={12}/> x402 PAYMENT
        <span className="ml-auto opacity-70">{shortTime(t.ts)}</span>
      </div>
      <div className="font-pixel text-lg text-[#1A1A1A]">
        <span className="font-semibold">{from.name}</span>
        <span className="mx-1.5">paid</span>
        <span className="font-semibold">{to.name}</span>
        <span className="mx-1.5 text-[#7a5a00] font-press text-[10px]">{t.amount.toFixed(2)} USDC</span>
      </div>
      <div className="font-pixel text-base text-[#5C5042]">
        for <span className="text-[#1A1A1A]">{t.item}</span>
      </div>
      <a href={`${ARBISCAN}/tx/${t.tx_hash}`} target="_blank" rel="noreferrer"
         className="font-press text-[8px] text-[#5C5042] hover:text-[#1A1A1A] flex items-center gap-1 mt-1">
        {shortHash(t.tx_hash)} <ExternalLink size={9}/>
      </a>
    </div>
  );
}
