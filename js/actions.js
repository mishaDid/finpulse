import { update, state } from './state.js';
import { uid } from './utils.js';

export function addTransaction({ type, amount, cat, note = '' }) {
  update(s => {
    const tx = {
      id: uid(),
      type,
      amount: Math.abs(Number(amount) || 0),
      cat: cat || 'other',
      note: note.trim(),
      ts: Date.now()
    };
    s.transactions.unshift(tx);
    s.balance += type === 'income' ? tx.amount : -tx.amount;
  });
}

export function deleteTransaction(id) {
  update(s => {
    const idx = s.transactions.findIndex(t => t.id === id);
    if (idx === -1) return;
    const tx = s.transactions[idx];
    s.balance -= tx.type === 'income' ? tx.amount : -tx.amount;
    s.transactions.splice(idx, 1);
  });
}

export function setBalance(value) {
  update(s => { s.balance = Math.max(0, Number(value) || 0); });
}

export function addGoal({ title, target, saved, emoji, deadline = null }) {
  update(s => {
    s.goals.unshift({
      id: uid(),
      title: title.trim() || 'Без названия',
      target: Math.max(1, Number(target) || 1),
      saved: Math.max(0, Number(saved) || 0),
      emoji: emoji || '🎯',
      deadline: deadline || null,
      createdAt: Date.now()
    });
  });
}

export function deleteGoal(id) {
  update(s => {
    const idx = s.goals.findIndex(g => g.id === id);
    if (idx === -1) return;
    const goal = s.goals[idx];
    s.balance += goal.saved;
    s.goals.splice(idx, 1);
  });
}

export function contributeToGoal(id, amount) {
  const goal = state.goals.find(g => g.id === id);
  if (!goal) return { ok: false, reason: 'notfound' };

  const value = Math.abs(Number(amount) || 0);
  if (value <= 0) return { ok: false, reason: 'amount' };
  if (value > state.balance) return { ok: false, reason: 'balance' };

  update(s => {
    const g = s.goals.find(x => x.id === id);
    if (!g) return;
    g.saved += value;
    s.balance -= value;
    s.transactions.unshift({
      id: uid(),
      type: 'expense',
      amount: value,
      cat: 'other',
      note: `Цель: ${g.title}`,
      ts: Date.now()
    });
  });
  return { ok: true };
}

export function setSetting(key, value) {
  update(s => { s.settings[key] = value; });
}
