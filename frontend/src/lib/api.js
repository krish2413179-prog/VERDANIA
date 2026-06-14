import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

const client = axios.create({ baseURL: API, timeout: 30000 });

export const api = {
  agents:        () => client.get('/agents').then(r => r.data),
  player:        () => client.get('/player').then(r => r.data),
  shop:          (loc) => client.get(`/shop/${loc}`).then(r => r.data),
  buy:           (location, sku, qty=1) => client.post('/shop/buy', { location, sku, qty }).then(r => r.data),
  transactions:  (limit=30) => client.get('/transactions', { params: { limit } }).then(r => r.data),
  messages:      (limit=20) => client.get('/messages', { params: { limit } }).then(r => r.data),
  dialogue:      (loc) => client.get(`/dialogue/${loc}`).then(r => r.data),
  stats:         () => client.get('/economy/stats').then(r => r.data),
  quests:        () => client.get('/quests').then(r => r.data),
  genQuest:      (difficulty='Normal') => client.post('/quests/generate', { difficulty }).then(r => r.data),
  acceptQuest:   (id) => client.post(`/quests/${id}/accept`).then(r => r.data),
  completeQuest: (id) => client.post(`/quests/${id}/complete`).then(r => r.data),
  negotiate:     (quest_id, offer, msg='') => client.post('/quests/negotiate', { quest_id, offer, player_message: msg }).then(r => r.data),
  seed:          () => client.post('/seed').then(r => r.data),
};

export const ARBISCAN = 'https://sepolia.arbiscan.io';
