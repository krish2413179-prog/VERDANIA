import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import VillageSvg from '../components/VillageSvg';
import AgentBrain from '../components/AgentBrain';
import Ticker from '../components/Ticker';
import { useAgents } from '../lib/store';

export default function VillageMap() {
  const nav = useNavigate();
  const agents = useAgents(3500);
  const activeIds = useMemo(() => {
    const s = new Set();
    agents.forEach(a => { if (a.status === 'active' || a.status === 'busy') s.add(a.location); });
    return s;
  }, [agents]);

  const onSelect = (id) => {
    if (id === 'quest_hall') nav('/quest-hall');
    else nav(`/location/${id}`);
  };

  return (
    <div className="flex h-full w-full">
      {/* LEFT: Game world */}
      <div className="relative flex-1 sky-bg overflow-hidden" data-testid="village-left-panel">
        {/* Twinkling stars in the upper sky */}
        <div className="absolute inset-0 pointer-events-none">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="twinkle absolute w-1 h-1 bg-white rounded-full"
                 style={{
                   top: `${5 + Math.random()*40}%`,
                   left: `${Math.random()*100}%`,
                   animationDelay: `${Math.random()*3}s`,
                 }}/>
          ))}
        </div>

        {/* Title bar */}
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 snes-window px-4 py-2" data-testid="village-title">
          <div className="mario-title text-base sm:text-lg">~ VILLAGE OF VERDANIA ~</div>
        </div>

        {/* SVG map */}
        <div className="absolute inset-0 px-4 pb-16 pt-14">
          <VillageSvg activeIds={activeIds} onSelect={onSelect} />
        </div>

        <Ticker />
      </div>

      {/* RIGHT: Agent brain */}
      <div className="w-[42%] min-w-[420px] max-w-[640px] h-full pb-12">
        <AgentBrain title="VILLAGE ECONOMY · LIVE A2A FEED" />
      </div>
    </div>
  );
}
