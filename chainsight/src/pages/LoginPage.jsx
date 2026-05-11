import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link, ShieldCheck, Eye, EyeOff } from 'lucide-react';

export function LoginPage({ onLogin }) {
  const { login } = useAuth();
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [showPw,   setShowPw]   = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      onLogin?.();
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  const input = (value, onChange, type = 'text', placeholder = '') => ({
    value, onChange: e => onChange(e.target.value), type, placeholder,
    style: {
      width: '100%', padding: '11px 14px', borderRadius: 8,
      background: '#0a0f1a', border: '1px solid #1a2332',
      color: '#f1f5f9', fontSize: 14, fontFamily: 'var(--font-sans)',
      outline: 'none', transition: 'border-color 0.2s',
    },
    onFocus: e => { e.target.style.borderColor = '#3b82f6'; },
    onBlur:  e => { e.target.style.borderColor = '#1a2332'; },
  });

  return (
    <div style={{
      minHeight: '100vh', background: '#07090f',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <div style={{ width: 420, padding: '0 24px' }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div style={{
            width: 52, height: 52, borderRadius: 14,
            background: 'linear-gradient(135deg,#1d4ed8,#6d28d9)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 16px',
          }}>
            <Link size={26} color="#fff" />
          </div>
          <div style={{ fontSize: 26, fontWeight: 800, color: '#f1f5f9', letterSpacing: '-0.04em' }}>ChainSight</div>
          <div style={{ fontSize: 13, color: '#475569', marginTop: 4 }}>Supply Chain Platform</div>
        </div>

        {/* Card */}
        <div style={{
          background: '#111827', border: '1px solid #1a2332',
          borderRadius: 16, padding: 32,
        }}>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#f1f5f9', marginBottom: 4 }}>Sign in</div>
          <div style={{ fontSize: 13, color: '#475569', marginBottom: 24 }}>
            {import.meta.env.DEV
              ? 'Dev mode — any credentials work. Prefix email with "manager@" or "ops@" for different roles.'
              : 'Sign in with your AWS Cognito credentials'}
          </div>

          {error && (
            <div style={{
              padding: '10px 14px', background: '#ef444422', border: '1px solid #ef444433',
              borderRadius: 8, color: '#fca5a5', fontSize: 13, marginBottom: 20,
            }}>{error}</div>
          )}

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 12, color: '#64748b', fontWeight: 600, display: 'block', marginBottom: 6 }}>
                Email address
              </label>
              <input {...input(email, setEmail, 'email', 'you@company.com')} required />
            </div>

            <div style={{ marginBottom: 24 }}>
              <label style={{ fontSize: 12, color: '#64748b', fontWeight: 600, display: 'block', marginBottom: 6 }}>
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <input {...input(password, setPassword, showPw ? 'text' : 'password', '••••••••••••')} required />
                <button
                  type="button"
                  onClick={() => setShowPw(v => !v)}
                  style={{
                    position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer', color: '#475569', padding: 2,
                  }}
                >
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%', padding: '12px', borderRadius: 8, border: 'none',
                background: loading ? '#1e293b' : 'linear-gradient(135deg,#1d4ed8,#6d28d9)',
                color: loading ? '#334155' : '#fff',
                fontSize: 14, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer',
                transition: 'all 0.2s', letterSpacing: '0.02em',
              }}
            >
              {loading ? 'Signing in...' : 'Sign in →'}
            </button>
          </form>

          {/* Role legend for dev */}
          {import.meta.env.DEV && (
            <div style={{ marginTop: 24, padding: '14px', background: '#0a0f1a', borderRadius: 8, border: '1px solid #1a2332' }}>
              <div style={{ fontSize: 11, color: '#334155', fontWeight: 600, marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Dev Quick Logins</div>
              {[
                ['manager@co.com', 'any', 'procurement-manager'],
                ['ops@co.com',     'any', 'logistics-ops'],
                ['staff@co.com',   'any', 'warehouse-staff'],
              ].map(([e, p, r]) => (
                <div key={e} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                  <button
                    onClick={() => { setEmail(e); setPassword('password'); }}
                    style={{ background: 'none', border: 'none', color: '#3b82f6', fontSize: 11, cursor: 'pointer', fontFamily: 'var(--font-mono)', padding: 0 }}
                  >{e}</button>
                  <span style={{ fontSize: 11, color: '#334155' }}>{r}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ textAlign: 'center', marginTop: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <ShieldCheck size={13} color="#334155" />
            <span style={{ fontSize: 12, color: '#334155' }}>Secured by AWS Cognito</span>
          </div>
        </div>
      </div>
    </div>
  );
}
