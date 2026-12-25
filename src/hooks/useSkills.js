import { useState, useEffect, useCallback, useRef } from 'react';

export function useSkills(supabase, userId) {
  const [skills, setSkills] = useState([]);
  const [isLoading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const request = useRef(0);

  const refresh = useCallback(async () => {
    const id = ++request.current;
    const result = await supabase.from('todos')
      .select('id,title,status')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (id !== request.current) return;
    if (result.error) setError('读取失败，请检查网络或数据库权限后刷新。');
    else setSkills(result.data);
    setLoading(false);
  }, [supabase, userId]);

  useEffect(() => {
    const channel = supabase.channel(`todos-realtime-${userId}`).on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'todos', filter: `user_id=eq.${userId}` },
      refresh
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
  const moveSkill = useCallback((id, status) => update(id, { status }), [update]);

  const inbox = skills.filter(item => !item.status || item.status === 'inbox').length;
  const stats = { inbox, stacked: skills.length - inbox };
  return { skills, isLoading, error, stats, addSkill, deleteSkill, editSkill, moveSkill };
}
