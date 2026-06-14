import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import AgentBrain from '../components/AgentBrain';
import AgentIcon, { AGENT_LOOKUP } from '../components/AgentIcon';
import { api } from '../lib/api';
import { ArrowLeft, ShoppingBag, MessageSquare, Coins } from 'lucide-react';
import * as Icons from 'lucide-react';
import { toast } from 'sonner';

const LOC_TITLES = {
  market: 'THE MARKET',
  farm: 'WHEATLAND FARM',
  blacksmith: "HILD'S FORGE",
  inn: 'THE WANDERING INN',
  dungeon: 'SHADOW DUNGEON',
};

const LOC_AGENT = {
  market: 'merchant', farm: 'farmer', blacksmith: 'blacksmith', inn: 'innkeeper', dungeon: 'boss',
};

export default function LocationView() {
  const { locId } = useParams();
  const nav = useNavigate();
  const [shop, setShop] = useState({ items: [] });
  const [dialogue, setDialogue] = useState({ text: 'Loading dialogue from Venice AI…', speaker: '' });
  const [thoughts, setThoughts] = useState([]);
  const [buying, setBuying] = useState(null);

  const agentId = LOC_AGENT[locId];
  const agentMeta = AGENT_LOOKUP[agentId] || { name: 'NPC', icon: 'User', color: '#fff' };

  useEffect(() => {
    let alive = true;
    setThoughts(['Initializing agent…']);
    (async () => {
      try {
        if (locId === 'dungeon') {
          setShop({ items: [] });
        } else {
          const s = await api.shop(locId);
          if (alive) setShop(s);
        }
        setThoughts(t => [...t, 'Checking inventory…']);
        setThoughts(t => [...t, 'Calling Venice AI for fresh dialogue…']);
        const d = await api.dialogue(locId);
        if (alive) {
          setDialogue(d);
          setThoughts(t => [...t, 'Generated dialogue ✓', 'Awaiting traveler input…']);
        }
      } catch (e) {
        if (alive) setDialogue({ text: 'Hail, traveler. What brings thee here?', speaker: agentMeta.name });
      }
    })();
    return () => { alive = false; };
  }, [locId]);

  const onBuy = async (item) => {
    setBuying(item.sku);
    setThoughts(t => [...t, `Processing payment for ${item.name}…`, 'Broadcasting x402 tx on Arbitrum Sepolia…']);
    try {
      const res = await api.buy(locId, item.sku, 1);
      toast.success(`Bought ${item.name} for ${item.price.toFixed(2)} USDC`, { description: `tx ${res.tx.tx_hash.slice(0,10)}…` });
      const s = await api.shop(locId);
      setShop(s);
      setThoughts(t => [...t, '✓ Payment confirmed', `Settled ${item.price} USDC to ${agentMeta.name}`]);
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Buy failed');
    } finally {
      setBuying(null);
    }
  };

  return (
    <div className="flex h-full w-full">
      {/* LEFT: Game world */}
      <div className="relative flex-1 sky-bg overflow-hidden" data-testid="location-left-panel">
        <div className="absolute inset-0 px-6 py-6 flex flex-col">
          {/* Back button */}
          <button onClick={() => nav('/')} className="rpg-btn self-start mb-4" data-testid="back-to-village-btn">
            <ArrowLeft size={12} className="inline mr-1 -mt-0.5"/> VILLAGE
          </button>

          {/* Location title */}
          <div className="snes-window mb-4">
            <div className="snes-title">{LOC_TITLES[locId] || locId}</div>
          </div>

          {/* NPC card */}
          <div className="snes-window mb-4" data-testid="npc-card">
            <div className="snes-title flex items-center gap-2">
              <AgentIcon name={agentMeta.icon} size={12}/> {agentMeta.name}
            </div>
            <div className="snes-window-inner">
              <div className="flex items-start gap-3">
                <div className="w-16 h-16 rounded border-2 border-[#D1E2FF] bob flex items-center justify-center" style={{ background: agentMeta.color }}>
                  <AgentIcon name={agentMeta.icon} size={32} className="text-white"/>
                </div>
                <div className="flex-1 font-pixel text-xl leading-snug">
                  <span className="text-[#FFD700]">&ldquo;</span>{dialogue.text}<span className="text-[#FFD700]">&rdquo;</span>
                </div>
              </div>
            </div>
          </div>

          {/* Shop inventory */}
          {shop.items.length > 0 && (
            <div className="snes-window flex-1 overflow-hidden flex flex-col" data-testid="shop-card">
              <div className="snes-title flex items-center gap-2">
                <ShoppingBag size={12}/> WARES FOR SALE
              </div>
              <div className="snes-window-inner overflow-y-auto dark-scroll grid grid-cols-2 gap-3">
                {shop.items.map(item => {
                  const Icon = Icons[item.icon] || Icons.Box;
                  return (
                    <div key={item.sku}
                         className="bg-[#0a1230] border-2 border-[#D1E2FF] rounded p-3 flex flex-col"
                         data-testid={`item-${item.sku}`}>
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-10 h-10 rounded bg-[#1f3a8a] flex items-center justify-center border-2 border-[#FFD700]">
                          <Icon size={20} className="text-[#FFD700]"/>
                        </div>
                        <div>
                          <div className="font-pixel text-lg leading-none">{item.name}</div>
                          <div className="font-press text-[8px] text-[#9bb6e6]">stock: {item.stock}</div>
                        </div>
                      </div>
                      <div className="mt-auto flex items-center justify-between">
                        <span className="flex items-center gap-1 font-press text-[10px] text-[#FFD700]">
                          <Coins size={11}/> {item.price.toFixed(2)}
                        </span>
                        <button
                          onClick={() => onBuy(item)}
                          disabled={item.stock <= 0 || buying === item.sku}
                          className="rpg-btn gold py-1.5 px-3"
                          data-testid={`buy-${item.sku}-btn`}
                        >
                          {buying === item.sku ? '...' : 'BUY'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          {locId === 'dungeon' && (
            <div className="snes-window flex-1">
              <div className="snes-window-inner font-pixel text-xl text-[#FFD700]">
                The dungeon air is thick with menace. Take a quest from the Quest Hall to challenge the Shadow Beast.
              </div>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT: Agent brain */}
      <div className="w-[42%] min-w-[420px] max-w-[640px] h-full">
        <AgentBrain title={`${agentMeta.name.toUpperCase()} · AGENT BRAIN`} focusAgent={agentId} thoughts={thoughts.slice(-5)} />
      </div>
    </div>
  );
}
