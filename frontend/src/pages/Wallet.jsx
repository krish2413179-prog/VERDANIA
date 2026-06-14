import React from 'react';
import { useNavigate } from 'react-router-dom';
import AgentBrain from '../components/AgentBrain';
import { usePlayer, useTransactions, shortHash, shortTime } from '../lib/store';
import { ArrowLeft, Coins, ExternalLink, Wallet as WalletIcon, Zap } from 'lucide-react';
import * as Icons from 'lucide-react';
import { ARBISCAN } from '../lib/api';

export default function Wallet() {
  const nav = useNavigate();
  const [player] = usePlayer(3000);
  const txs = useTransactions(40, 3500);
  const playerTxs = txs.filter(t => t.from_agent === 'player' || t.to_agent === 'player');

  return (
    <div className="flex h-full w-full">
      <div className="relative flex-1 overflow-hidden flex flex-col"
           style={{ background: 'linear-gradient(180deg, #1f3a8a 0%, #0a1230 100%)' }}>
        <div className="p-6 flex flex-col h-full">
          <button onClick={() => nav('/')} className="rpg-btn self-start mb-4" data-testid="back-to-village-btn">
            <ArrowLeft size={12} className="inline mr-1 -mt-0.5"/> VILLAGE
          </button>

          <div className="snes-window mb-4">
            <div className="snes-title flex items-center gap-2"><WalletIcon size={12}/> YOUR CHARACTER</div>
            <div className="snes-window-inner flex items-center gap-4">
              <div className="w-20 h-20 rounded border-2 border-[#FFD700] bob flex items-center justify-center" style={{ background:'#FFD23F' }}>
                <Icons.UserRound size={42} className="text-[#1a2238]"/>
              </div>
              <div className="flex-1">
                <div className="font-press text-[10px] text-[#FFD700] mb-1">GASLESS WALLET · 1Shot · Arbitrum Sepolia</div>
                <div className="font-pixel text-base text-[#9bb6e6] flex items-center gap-2" data-testid="wallet-address">
                  <Zap size={14} className="text-[#FFD700]"/>
                  {player ? shortHash(player.wallet_address) : '…'}
                  <span className="font-press text-[8px] opacity-70">no MetaMask needed</span>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <Coins size={20} className="text-[#FFD700]"/>
                  <span className="font-press text-[20px] text-[#FFD700]" data-testid="wallet-balance">
                    {player ? player.balance_usdc.toFixed(2) : '0.00'}
                  </span>
                  <span className="font-pixel text-xl text-[#FFD700]">USDC</span>
                </div>
              </div>
              <a href={`${ARBISCAN}/address/${player?.wallet_address || ''}`} target="_blank" rel="noreferrer"
                 className="rpg-btn gold" data-testid="view-arbiscan-btn">
                ARBISCAN <ExternalLink size={11} className="inline ml-1 -mt-0.5"/>
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 flex-1 min-h-0">
            {/* Inventory */}
            <div className="snes-window flex flex-col">
              <div className="snes-title">INVENTORY</div>
              <div className="snes-window-inner flex-1 overflow-y-auto dark-scroll">
                {(!player || player.inventory.length === 0) && (
                  <div className="font-pixel text-xl text-[#9bb6e6] italic">No items yet. Buy something from the Market!</div>
                )}
                <div className="grid grid-cols-3 gap-2">
                  {player?.inventory?.map((it, i) => {
                    const Icon = Icons[it.icon] || Icons.Box;
                    return (
                      <div key={i} className="bg-[#0a1230] border-2 border-[#D1E2FF] rounded p-2 flex flex-col items-center" data-testid={`inv-${it.sku}`}>
                        <div className="w-12 h-12 rounded bg-[#1f3a8a] flex items-center justify-center border-2 border-[#FFD700]">
                          <Icon size={26} className="text-[#FFD700]"/>
                        </div>
                        <div className="font-pixel text-base mt-1 text-center leading-tight">{it.name}</div>
                        <div className="font-press text-[8px] text-[#FFD700]">×{it.qty}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Tx history */}
            <div className="snes-window flex flex-col">
              <div className="snes-title">RECENT TRANSACTIONS</div>
              <div className="snes-window-inner flex-1 overflow-y-auto dark-scroll space-y-2">
                {playerTxs.length === 0 && (
                  <div className="font-pixel text-xl text-[#9bb6e6] italic">No transactions yet.</div>
                )}
                {playerTxs.map((t, i) => {
                  const isOut = t.from_agent === 'player';
                  return (
                    <a key={t.id} href={`${ARBISCAN}/tx/${t.tx_hash}`} target="_blank" rel="noreferrer"
                       data-testid={`tx-${i}`}
                       className="block bg-[#0a1230] border-2 border-[#D1E2FF] rounded p-2 hover:border-[#FFD700] transition-colors">
                      <div className="flex items-center justify-between">
                        <span className="font-pixel text-lg">{isOut ? '↗' : '↘'} {t.item}</span>
                        <span className={`font-press text-[10px] ${isOut ? 'text-[#ff9b9b]' : 'text-[#5dc46d]'}`}>
                          {isOut ? '-' : '+'}{t.amount.toFixed(2)} USDC
                        </span>
                      </div>
                      <div className="flex items-center justify-between mt-0.5">
                        <span className="font-press text-[8px] text-[#9bb6e6]">{shortHash(t.tx_hash)}</span>
                        <span className="font-press text-[8px] text-[#9bb6e6]">{shortTime(t.ts)}</span>
                      </div>
                    </a>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-3 font-press text-[9px] text-[#FFD700] text-center">
            ⚡ all transactions gasless · powered by 1Shot relayer on Arbitrum Sepolia
          </div>
        </div>
      </div>

      <div className="w-[42%] min-w-[420px] max-w-[640px] h-full">
        <AgentBrain title="WALLET · PAYMENT FEED" focusAgent="player"/>
      </div>
    </div>
  );
}
