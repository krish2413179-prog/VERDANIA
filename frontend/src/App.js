import { useEffect, useState } from 'react';
import './App.css';
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import VillageMap from './pages/VillageMap';
import LocationView from './pages/LocationView';
import QuestHall from './pages/QuestHall';
import Wallet from './pages/Wallet';
import EconomyDashboard from './components/EconomyDashboard';
import { Coins, Map, ScrollText, Wallet as WalletIcon, Activity } from 'lucide-react';
import { usePlayer } from './lib/store';

function TopNav({ onOpenEconomy }) {
  const loc = useLocation();
  const [player] = usePlayer(4000);
  const link = (to, label, Icon) => (
    <Link
      to={to}
      data-testid={`nav-${label.toLowerCase().replace(/\s+/g,'-')}`}
      className={`flex items-center gap-2 px-3 py-2 rounded font-pixel text-lg tracking-wide transition-all ${loc.pathname === to ? 'bg-[#3a5cbf] text-white' : 'text-[#D1E2FF] hover:bg-[#1f3a8a]/60'}`}
    >
      <Icon size={18} /> {label}
    </Link>
  );
  return (
    <header className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-4 py-2 bg-[#0a1230]/90 backdrop-blur border-b-4 border-[#D1E2FF]">
      <Link to="/" className="flex items-center gap-3" data-testid="nav-logo">
        <div className="w-9 h-9 rounded bg-[#C44F3F] border-2 border-[#fff] flex items-center justify-center font-press text-white text-[10px]">CV</div>
        <div className="mario-title text-base sm:text-xl">CRYPTO VILLAGE</div>
      </Link>
      <nav className="hidden md:flex items-center gap-1">
        {link('/', 'Village', Map)}
        {link('/quest-hall', 'Quests', ScrollText)}
        {link('/wallet', 'Wallet', WalletIcon)}
        <button data-testid="open-economy-btn" onClick={onOpenEconomy}
          className="flex items-center gap-2 px-3 py-2 rounded font-pixel text-lg tracking-wide text-[#FFD700] hover:bg-[#1f3a8a]/60">
          <Activity size={18} /> Economy <span className="font-press text-[9px] opacity-70">[E]</span>
        </button>
      </nav>
      <div className="flex items-center gap-2 px-3 py-1.5 rounded bg-[#1a2238] border-2 border-[#FFD700]">
        <Coins size={16} className="text-[#FFD700]" />
        <span className="font-pixel text-xl text-[#FFD700]" data-testid="header-balance">
          {player ? player.balance_usdc.toFixed(2) : '...'}
        </span>
        <span className="font-press text-[8px] text-[#FFD700] opacity-80">USDC</span>
      </div>
    </header>
  );
}

function App() {
  const [econOpen, setEconOpen] = useState(false);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'e' || e.key === 'E') {
        if (document.activeElement && ['INPUT','TEXTAREA'].includes(document.activeElement.tagName)) return;
        setEconOpen(v => !v);
      }
      if (e.key === 'Escape') setEconOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <div className="App">
      <BrowserRouter>
        <TopNav onOpenEconomy={() => setEconOpen(true)} />
        <div className="pt-[58px] h-screen overflow-hidden">
          <Routes>
            <Route path="/" element={<VillageMap />} />
            <Route path="/location/:locId" element={<LocationView />} />
            <Route path="/quest-hall" element={<QuestHall />} />
            <Route path="/wallet" element={<Wallet />} />
          </Routes>
        </div>
        {econOpen && <EconomyDashboard onClose={() => setEconOpen(false)} />}
      </BrowserRouter>
    </div>
  );
}

export default App;
