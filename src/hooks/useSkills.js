import { useState, useEffect, useCallback, useRef } from 'react';

import { insertBefore, orderedRows, zoneOf } from './skillOrder';

function readOrder(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    if (value && typeof value === 'object' && !Array.isArray(value)) return value;
  } catch {
    // Private browsing may disable storage. Sorting still works for this visit.
  }
  return {};
}

export function useSkills(supabase, userId) {
  const [skills, setSkills] = useState([]);
  const [isLoading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const request = useRef(null);
  const rows = useRef([]);
  const pending = useRef(new Map());
  const storageKey = `skilltree:order:v1:${userId}`;
  const [initialOrder] = useState(() => readOrder(storageKey));
  const order = useRef(initialOrder);

  const renderRows = useCallback(() => {
    setSkills(orderedRows(rows.current, order.current, pending.current));
  }, []);

  const persist = useCallback(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(order.current));
    } catch {
      setError('浏览器无法保存排序，刷新后顺序可能丢失。');
    }
  }, [storageKey]);

  const refresh = useCallback(async () => {
    // A read already on the wire may return a snapshot from before a move.
    const acknowledged = new Map();
    request.current = acknowledged;
    const result = await supabase.from('todos')
      .select('id,title,status')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (acknowledged !== request.current) return;
    request.current = null;
    if (result.error) setError('读取失败，请检查网络或数据库权限后刷新。');
    else {
      rows.current = result.data.map(row => ({
        ...row, status: acknowledged.get(row.id) ?? zoneOf(row),
      }));
      renderRows();
    }
    setLoading(false);
  }, [supabase, userId, renderRows]);

  useEffect(() => {
    const channel = supabase.channel(`todos-realtime-${userId}`).on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'todos', filter: `user_id=eq.${userId}` },
      ({ new: row }) => {
        // An in-flight move already has its own acknowledgement.
        if (row?.status && pending.current.get(row.id)?.writing === row.status) return;
        const current = row && rows.current.find(card => card.id === row.id);
        if (current && current.status === row.status && current.title === row.title) return;
        refresh();
      }
    ).subscribe(status => {
      if (status === 'SUBSCRIBED') refresh();
    });
    const start = setTimeout(refresh, 0);
    return () => {
      clearTimeout(start);
      supabase.removeChannel(channel);
    };
  }, [refresh, supabase, userId]);

  const save = useCallback(async query => {
    const result = await query.select('id').single();
    if (result.error) {
      setError('保存失败，请检查网络或数据库权限后重试。');
      return false;
    }
    setError('');
    await refresh();
    return true;
  }, [refresh]);

  const update = useCallback((id, patch) =>
    save(supabase.from('todos').update(patch).eq('user_id', userId).eq('id', id)),
  [supabase, userId, save]);

  const addSkill = useCallback(title => title.trim() && save(
    supabase.from('todos').insert({ title: title.trim(), status: 'inbox', user_id: userId })
  ), [supabase, userId, save]);
  const deleteSkill = useCallback(id => save(
    supabase.from('todos').delete().eq('user_id', userId).eq('id', id)
  ), [supabase, userId, save]);
  const editSkill = useCallback((id, title) =>
    title?.trim() && update(id, { title: title.trim() }), [update]);

  // Serialize writes per card. While a request is running, keep only the
  // latest destination. Server reads are always overlaid with pending moves.
  const syncMove = useCallback(async (id, move) => {
    while (move.target !== move.saved) {
      const status = move.target;
      move.writing = status;
      try {
        const { error } = await supabase.from('todos').update({ status })
          .eq('user_id', userId).eq('id', id).select('id').single();
        if (error) throw error;
      } catch {
        if (move.target !== status && move.target !== move.saved) continue;
        pending.current.delete(id);
        renderRows();
        if (move.target !== move.saved) setError('移动未保存，已恢复上次保存的分类。请检查网络后重试。');
        refresh();
        return;
      }
      request.current?.set(id, status);
      move.saved = status;
      rows.current = rows.current.map(row => row.id === id ? { ...row, status } : row);
    }
    pending.current.delete(id);
    renderRows();
  }, [supabase, userId, refresh, renderRows]);

  const moveSkill = useCallback((id, status, beforeId) => {
    const visible = orderedRows(rows.current, order.current, pending.current);
    const card = visible.find(row => row.id === id);
    if (!card) return;
    const next = insertBefore(visible.filter(row => row.status === status), id, beforeId);
    if (!next) return;
    setError('');
    order.current[status] = next;
    persist();
    if (card.status !== status) {
      const move = pending.current.get(id);
      if (move) move.target = status;
      else {
        const entry = { target: status, saved: zoneOf(card) };
        pending.current.set(id, entry);
        syncMove(id, entry);
      }
    }
    renderRows();
  }, [persist, renderRows, syncMove]);

  const inbox = skills.filter(item => !item.status || item.status === 'inbox').length;
  const stats = { inbox, stacked: skills.length - inbox };
  return { skills, isLoading, error, stats, addSkill, deleteSkill, editSkill, moveSkill };
}
