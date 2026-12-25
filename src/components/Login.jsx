import { useEffect, useState } from 'react';

const screens = {
  login: ['SkillTree Login', 'Welcome back, Captain.', 'Enter System'],
  request: ['忘记密码', '输入登录邮箱，我们会发送重置链接。', '发送重置邮件'],
  sent: ['请查看邮箱', '如果邮箱已注册，你会收到一封重置邮件。请打开最新的链接，也可以检查垃圾邮件。'],
  checking: ['正在验证链接', '请稍候…'],
  expired: ['链接已失效', '链接可能已过期或使用过，请重新申请。', '重新申请'],
  reset: ['设置新密码', '请输入至少 8 位的新密码。', '保存新密码'],
  done: ['密码已更新', '请使用新密码登录 SkillTree。', '返回登录'],
};

const inputClass = 'w-full bg-app-bg/50 border border-app-border/20 rounded-xl px-4 py-3 text-app-text outline-none focus:border-app-primary/50 focus:ring-2 focus:ring-app-primary/20 transition-all';
const linkClass = 'text-sm text-app-primary font-medium hover:underline disabled:opacity-50';

function Login({ auth, recovery = false }) {
  const [screen, setScreen] = useState(recovery ? 'checking' : 'login');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [title, subtitle, action] = screens[screen];

  useEffect(() => {
    if (!recovery) return;
    let active = true;
    async function validate() {
      try {
        const { data, error } = await auth.getSession();
        if (!active) return;
        history.replaceState(null, '', '/');
        if (error || !data.session?.user || data.session.expires_at <= Date.now() / 1000) {
          setScreen('expired');
          return;
        }
        setEmail(data.session.user.email);
        setScreen('reset');
      } catch {
        if (active) {
          history.replaceState(null, '', '/');
          setScreen('expired');
        }
      }
    }
    validate();
    return () => { active = false; };
  }, [auth, recovery]);

  useEffect(() => {
    if (!seconds) return;
    const timer = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  function change(next) {
    setError('');
    if (next === 'login' && recovery) {
      window.location.replace('/');
      return;
    }
    setScreen(next);
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    if (screen === 'expired') return change('request');
    if (screen === 'done') return change('login');
    const form = new FormData(event.currentTarget);
    const password = form.get('password');
    setBusy(true);
    setError('');
    try {
      if (screen === 'login') {
        const { error } = await auth.signInWithPassword({ email: email.trim(), password });
        if (error) setError('登录失败，请检查邮箱、密码和网络连接。');
      } else if (screen === 'request' || screen === 'sent') {
        if (seconds) return;
        const { error } = await auth.resetPasswordForEmail(email.trim(), {
          redirectTo: window.location.origin + '/',
        });
        if (error) {
          if (error.status === 429) setSeconds(60);
          setError(error.status === 429 ? '发送过于频繁，请稍后再试。' : '邮件发送失败，请稍后重试。');
          return;
        }
        setSeconds(60);
        change('sent');
      } else if (screen === 'reset') {
        if (password !== form.get('confirm')) return setError('两次输入的密码不一致。');
        const { error } = await auth.updateUser({ password });
        if (error) {
          if ([401, 403].includes(error.status) || error.name === 'AuthSessionMissingError') {
            return change('expired');
          }
          setError(error.code === 'same_password' ? '新密码不能与原密码相同。' : '修改失败，请检查密码强度或稍后重试。');
          return;
        }
        change('done');
        await auth.signOut({ scope: 'local' }).catch(() => {});
      }
    } catch {
      setError('网络连接失败，请稍后重试。');
    } finally {
      setBusy(false);
    }
  }

  const sending = screen === 'sent' || screen === 'request';
  const reset = screen === 'reset';
  return (
    <div className="min-h-screen w-full bg-app-bg flex items-center justify-center p-4">
      <div className="bg-app-surface/50 backdrop-blur-lg border border-app-border/20 p-8 rounded-2xl w-full max-w-md shadow-2xl">
        <div className="flex flex-col items-center gap-4 mb-8 text-center" aria-live="polite">
          <div className="w-12 h-12 bg-app-primary flex items-center justify-center rounded-lg shadow-lg shadow-app-primary/20">
            <span className="text-white font-bold text-xl">S</span>
          </div>
          <h1 className="text-2xl font-bold text-app-text">{title}</h1>
          <p className="text-app-text/80 text-sm leading-6">{subtitle}</p>
          {(reset || screen === 'sent') && <p className="text-sm text-app-text break-all">{email}</p>}
        </div>
        <form key={screen} onSubmit={submit} className="space-y-6">
          {(screen === 'login' || screen === 'request') && (
            <label className="block space-y-2 text-sm font-medium text-app-text">
              <span>Email</span>
              <input type="email" autoComplete="username" value={email} disabled={busy}
                onChange={e => setEmail(e.target.value)} className={inputClass}
                placeholder="Enter your email" required />
            </label>
          )}
          {(screen === 'login' || reset) && (
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label htmlFor="password" className="text-sm font-medium text-app-text">{reset ? '新密码' : 'Password'}</label>
                {!reset && <button type="button" disabled={busy} onClick={() => change('request')} className={linkClass}>忘记密码？</button>}
              </div>
              <input id="password" name="password" type="password" required minLength={reset ? 8 : undefined}
                autoComplete={reset ? 'new-password' : 'current-password'} className={inputClass}
                placeholder={reset ? '至少 8 位' : 'Enter your password'} />
            </div>
          )}
          {reset && (
            <label className="block space-y-2 text-sm font-medium text-app-text">
              <span>确认新密码</span>
              <input name="confirm" type="password" autoComplete="new-password" required
                className={inputClass} placeholder="再次输入新密码" />
            </label>
          )}
          {error && <p role="alert" className="text-red-500 text-sm text-center">{error}</p>}
          {screen !== 'checking' && (
            <button type="submit" disabled={busy || (sending && seconds > 0)}
              className="w-full bg-app-primary hover:bg-app-primary/90 text-white font-bold py-3 px-4 rounded-xl shadow-lg shadow-app-primary/20 transition-all active:scale-95 disabled:opacity-50">
              {busy ? '处理中…' : sending && seconds ? `${seconds} 秒后可重发` : screen === 'sent' ? '重新发送' : action}
            </button>
          )}
          {!['login', 'done', 'checking'].includes(screen) && (
            <button type="button" disabled={busy} onClick={() => change('login')} className={linkClass + ' block mx-auto'}>返回登录</button>
          )}
        </form>
      </div>
    </div>
  );
}

export default Login;
