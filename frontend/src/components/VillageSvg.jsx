import React from 'react';

// Mario-RPG style top-down pixel village SVG.
// Returns building hit-zones (clickable) keyed by location id.
// `activeIds` is a Set of building ids that should glow.
export default function VillageSvg({ activeIds = new Set(), onSelect }) {
  const buildings = [
    { id: 'farm',        x: 110,  y: 130, w: 150, h: 120, label: 'FARM',         color: '#5EAA48', roof: '#8B5A2B' },
    { id: 'market',      x: 350,  y: 110, w: 160, h: 130, label: 'MARKET',       color: '#C44F3F', roof: '#7A2A1F' },
    { id: 'blacksmith',  x: 590,  y: 130, w: 150, h: 120, label: 'BLACKSMITH',   color: '#6E6E6E', roof: '#2F2F2F' },
    { id: 'quest_hall',  x: 110,  y: 360, w: 160, h: 130, label: 'QUEST HALL',   color: '#7B68EE', roof: '#3F2D9E' },
    { id: 'inn',         x: 360,  y: 360, w: 150, h: 130, label: 'INN',          color: '#D4A574', roof: '#7A4B16' },
    { id: 'dungeon',     x: 590,  y: 360, w: 160, h: 130, label: 'DUNGEON',      color: '#4A0E4E', roof: '#21062B' },
  ];
  // Decorations
  const trees = [
    [40, 100],[60, 280],[40, 460],[300, 280],[540, 280],[800, 100],[820, 290],[800, 470],[180, 290],[420, 290],[660, 290]
  ];
  const flowers = [[200,310],[440,310],[680,310],[260,560],[500,560],[740,560]];

  return (
    <svg viewBox="0 0 860 600" className="w-full h-full pixelated" preserveAspectRatio="xMidYMid meet">
      <defs>
        <pattern id="grass-pat" patternUnits="userSpaceOnUse" width="20" height="20">
          <rect width="20" height="20" fill="#5EAA48"/>
          <rect x="2" y="4"  width="2" height="3" fill="#3F7A30"/>
          <rect x="12" y="10" width="2" height="3" fill="#3F7A30"/>
          <rect x="6" y="14"  width="2" height="3" fill="#74C25C"/>
        </pattern>
        <pattern id="path-pat" patternUnits="userSpaceOnUse" width="14" height="14">
          <rect width="14" height="14" fill="#D6B07A"/>
          <rect x="0" y="0" width="2" height="2" fill="#B58E58"/>
          <rect x="8" y="6" width="2" height="2" fill="#B58E58"/>
        </pattern>
      </defs>

      {/* Grass field */}
      <rect width="860" height="600" fill="url(#grass-pat)"/>

      {/* Crossing dirt paths */}
      <rect x="0"   y="280" width="860" height="40" fill="url(#path-pat)"/>
      <rect x="410" y="0"   width="40"  height="600" fill="url(#path-pat)"/>

      {/* Trees */}
      {trees.map(([x, y], i) => (
        <g key={`tree-${i}`}>
          <rect x={x+10} y={y+24} width="6" height="14" fill="#5E3A1B"/>
          <circle cx={x+13} cy={y+18} r="16" fill="#2F7A2A"/>
          <circle cx={x+6}  cy={y+22} r="10" fill="#3F8A3A"/>
          <circle cx={x+20} cy={y+22} r="10" fill="#3F8A3A"/>
        </g>
      ))}

      {/* Flowers */}
      {flowers.map(([x, y], i) => (
        <g key={`f-${i}`}>
          <circle cx={x} cy={y} r="3" fill="#FFD700"/>
          <circle cx={x+6} cy={y+3} r="2.5" fill="#FF6B6B"/>
          <circle cx={x-5} cy={y+4} r="2.5" fill="#9B59B6"/>
        </g>
      ))}

      {/* Village center sign */}
      <g transform="translate(395, 295)">
        <rect x="0" y="0" width="50" height="14" fill="#8B5A2B" stroke="#3E2723" strokeWidth="2"/>
        <text x="25" y="11" fontFamily="VT323" fontSize="11" textAnchor="middle" fill="#fff">CENTER</text>
      </g>

      {/* Buildings */}
      {buildings.map(b => {
        const active = activeIds.has(b.id);
        return (
          <g key={b.id}
             data-testid={`building-${b.id}`}
             className={`cursor-pointer ${active ? 'glow-active' : ''}`}
             onClick={() => onSelect && onSelect(b.id)}
             style={{ transition: 'transform .15s' }}>
            {/* Shadow */}
            <rect x={b.x+6} y={b.y + b.h + 4} width={b.w} height="6" fill="rgba(0,0,0,0.35)"/>
            {/* Walls */}
            <rect x={b.x} y={b.y + 28} width={b.w} height={b.h - 28} fill={b.color} stroke="#1a1a1a" strokeWidth="2"/>
            {/* Brick lines */}
            <line x1={b.x} y1={b.y + 60} x2={b.x + b.w} y2={b.y + 60} stroke="#1a1a1a" strokeOpacity="0.25" strokeWidth="1"/>
            <line x1={b.x} y1={b.y + 90} x2={b.x + b.w} y2={b.y + 90} stroke="#1a1a1a" strokeOpacity="0.25" strokeWidth="1"/>
            {/* Roof */}
            <polygon points={`${b.x-6},${b.y+30} ${b.x + b.w/2},${b.y-6} ${b.x + b.w + 6},${b.y+30}`} fill={b.roof} stroke="#1a1a1a" strokeWidth="2"/>
            {/* Door */}
            <rect x={b.x + b.w/2 - 12} y={b.y + b.h - 38} width="24" height="38" fill="#3E2723" stroke="#1a1a1a" strokeWidth="2"/>
            <rect x={b.x + b.w/2 + 6} y={b.y + b.h - 22} width="3" height="3" fill="#FFD700"/>
            {/* Windows */}
            <rect x={b.x + 14} y={b.y + 42} width="18" height="14" fill="#FFE773" stroke="#1a1a1a" strokeWidth="2"/>
            <rect x={b.x + b.w - 32} y={b.y + 42} width="18" height="14" fill="#FFE773" stroke="#1a1a1a" strokeWidth="2"/>
            {/* Chimney + smoke */}
            <rect x={b.x + b.w - 30} y={b.y - 4} width="10" height="20" fill="#3E2723" stroke="#1a1a1a" strokeWidth="2"/>
            {active && (
              <g>
                <circle className="smoke" cx={b.x + b.w - 25} cy={b.y - 8} r="3" fill="#ddd" opacity="0.7"/>
                <circle className="smoke" style={{ animationDelay: '1s' }} cx={b.x + b.w - 22} cy={b.y - 8} r="3" fill="#ccc" opacity="0.7"/>
              </g>
            )}
            {/* Label */}
            <g transform={`translate(${b.x + b.w/2}, ${b.y + b.h - 6})`}>
              <rect x="-44" y="0" width="88" height="16" fill="#1a2238" stroke="#D1E2FF" strokeWidth="1.5" rx="2"/>
              <text x="0" y="12" fontFamily="VT323" fontSize="13" textAnchor="middle" fill="#fff">{b.label}</text>
            </g>
            {/* Active indicator */}
            {active && (
              <circle cx={b.x + b.w - 8} cy={b.y + 36} r="5" fill="#FFD700" stroke="#fff" strokeWidth="1.5">
                <animate attributeName="opacity" values="1;0.4;1" dur="1.6s" repeatCount="indefinite"/>
              </circle>
            )}
          </g>
        );
      })}

      {/* Bobbing player avatar at center */}
      <g className="bob" transform="translate(415, 305)">
        <rect x="0" y="0" width="18" height="18" fill="#FFD23F" stroke="#000" strokeWidth="1.5"/>
        <rect x="3" y="4" width="3" height="3" fill="#000"/>
        <rect x="12" y="4" width="3" height="3" fill="#000"/>
        <rect x="6" y="11" width="6" height="2" fill="#000"/>
        <rect x="0" y="18" width="18" height="6" fill="#0066cc"/>
      </g>

      {/* Clouds */}
      <g opacity="0.85">
        <ellipse cx="120" cy="40" rx="30" ry="9" fill="#fff"/>
        <ellipse cx="135" cy="34" rx="22" ry="8" fill="#fff"/>
        <ellipse cx="700" cy="50" rx="35" ry="10" fill="#fff"/>
        <ellipse cx="720" cy="44" rx="22" ry="8" fill="#fff"/>
      </g>
    </svg>
  );
}
