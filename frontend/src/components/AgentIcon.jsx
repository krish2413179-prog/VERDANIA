import React from 'react';
import * as Icons from 'lucide-react';

export default function AgentIcon({ name = 'User', size = 16, className = '' }) {
  const I = Icons[name] || Icons.User;
  return <I size={size} className={className} />;
}

export const AGENT_LOOKUP = {
  player:      { name: 'You',                icon: 'UserRound',     color: '#FFD23F' },
  farmer:      { name: 'Farmer Eldra',       icon: 'Wheat',         color: '#5EAA48' },
  merchant:    { name: 'Merchant Bob',       icon: 'Store',         color: '#C44F3F' },
  blacksmith:  { name: 'Blacksmith Hild',    icon: 'Hammer',        color: '#8B5A2B' },
  quest_giver: { name: 'Sage Mirenna',       icon: 'ScrollText',    color: '#7B68EE' },
  innkeeper:   { name: 'Innkeeper Fim',      icon: 'Beer',          color: '#D4A574' },
  boss:        { name: 'Shadow Beast',       icon: 'Skull',         color: '#4A0E4E' },
};
