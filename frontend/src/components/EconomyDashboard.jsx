import React from 'react';
import { useAgents, useTransactions, shortHash, shortTime } from '../lib/store';
import AgentIcon, { AGENT_LOOKUP } from './AgentIcon';
import { X, Coins, Zap, ExternalLink, Activity } from 'lucide-react';
import { ARBISCAN } from '../lib/api';

export default function EconomyDashboard({ onClose }) {
  const agents = useAgents(2500);
  const txs = useTransactions(20, 2500);
  const a2a = txs.filter(t => t.kind === 'a2a');
  const totalVolume = a2a.reduce((s, t) => s + t.amount, 0);

  const statusDot = (s) => ({
    active:   { color: '#5dc46d', label: 'ACTIVE'   },
    busy:     { color: '#FFB800', label: 'BUSY'     },
    idle:     { color: '#9bb6e6', label: 'IDLE'     },
    defeated: { color: '#d75757', label: 'DEFEATED' },
  })[s] || { color: '#9bb6e6', label: s?.toUpperCase() || 'IDLE' };

  return (
    <div className="fixed inset-0 z-40 bg-black/85 backdrop-blur-sm flex items-center justify-center p-6"
         onClick={onClose} data-testid="economy-dashboard">
      <div className="snes-window w-full max-w-5xl max-h-[90vh] flex flex-col" onClick={(e)=>e.stopPropagation()}>
        <div className="snes-title flex items-center justify-between">
          <span className="flex items-center gap-2"><Activity size={12}/> LIVE AGENT ECONOMY</span>
          <button onClick={onClose} className="text-[#FFD700] hover:text-white" data-testid="close-economy-btn"><X size={16}/></button>
        </div>
        <div className="snes-window-inner flex-1 overflow-y-auto dark-scroll grid md:grid-cols-2 gap-4">
          {/* Agents table */}
          <div>
            <div className="font-press text-[10px] text-[#FFD700] mb-2">AGENTS</div>
            <div className="space-y-1.5">
              {agents.map(a => {
                const meta = AGENT_LOOKUP[a.id] || { name: a.name, icon: 'User' };
                const sd = statusDot(a.status);
                return (
                  <div key={a.id} className="flex items-center gap-3 bg-[#0a1230] border-2 border-[#1f3a8a] rounded px-3 py-2" data-testid={`econ-agent-${a.id}`}>
                    <div className="w-9 h-9 rounded border-2 border-[#FFD700] flex items-center justify-center" style={{ background: a.color || meta.color || '#1f3a8a' }}>
                      <AgentIcon name={meta.icon} size={18} className="text-white"/>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-pixel text-lg text-white truncate">{a.name}</div>
                      <div className="font-press text-[8px] text-[#9bb6e6] truncate">{a.last_action}</div>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center gap-1 justify-end font-press text-[10px] text-[#FFD700]">
                        <Coins size={11}/> {a.balance_usdc.toFixed(2)}
                      </div>
                      <div className="flex items-center gap-1 justify-end font-press text-[8px]" style={{ color: sd.color }}>
                        <span className="w-1.5 h-1.5 rounded-full" style={{ background: sd.color }}/>{sd.label}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* A2A live transactions */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="font-press text-[10px] text-[#FFD700]">A2A TRANSACTIONS (LIVE)</div>
              <div className="font-press text-[10px] text-[#FFD700]">
                vol: <span className="text-white">{totalVolume.toFixed(2)} USDC</span>
              </div>
            </div>
            <div className="space-y-1.5 max-h-[60vh] overflow-y-auto dark-scroll">
              {a2a.map((t, i) => {
                const from = AGENT_LOOKUP[t.from_agent] || { name: t.from_agent };
                const to   = AGENT_LOOKUP[t.to_agent]   || { name: t.to_agent };
                return (
                  <a key={t.id} href={`${ARBISCAN}/tx/${t.tx_hash}`} target="_blank" rel="noreferrer"
                     data-testid={i < 5 ? `econ-tx-${i}` : undefined}
                     className="block bg-[#1a1208] border-2 border-[#FFD700] rounded px-3 py-2 hover:bg-[#2a1f0a]">
                    <div className="flex items-center gap-2 font-press text-[8px] text-[#FFD700]">
                      <Zap size={10}/> x402 · {shortTime(t.ts)}
                      <span className="ml-auto">{shortHash(t.tx_hash)} <ExternalLink size={9} className="inline -mt-0.5"/></span>
                    </div>
                    <div className="font-pixel text-lg text-white">
                      <span className="text-[#FFD700]">{from.name}</span>
                      <span className="mx-1.5 text-[#9bb6e6]">→</span>
                      <span className="text-[#FFD700]">{to.name}</span>
                      <span className="ml-2 text-[#5dc46d]">{t.amount.toFixed(2)} USDC</span>
                    </div>
                    <div className="font-pixel text-base text-[#9bb6e6]">for {t.item}</div>
                  </a>
                );
              })}
              {a2a.length === 0 && (
                <div className="font-pixel text-xl text-[#9bb6e6] italic text-center py-8">no A2A yet · agents are warming up…</div>
              )}
            </div>
          </div>
        </div>
        <div className="snes-title flex items-center justify-center font-press text-[8px]">
          PRESS [E] OR [ESC] TO CLOSE
        </div>
      </div>
    </div>
  );
}
