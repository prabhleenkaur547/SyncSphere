import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { LogIn, Layers } from 'lucide-react';

export function LoginPage({ onNavigateRegister }) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const demoAccounts = [
    { name: 'Kiran', email: 'kiran@collab.test', password: 'Password123!', role: 'Owner' },
    { name: 'Prabhleen', email: 'prabhleen@collab.test', password: 'Password123!', role: 'Editor' },
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login({ email, password });
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleAccountSuggestion = (account) => {
    setEmail(account.email);
    setPassword(account.password);
    setShowSuggestions(false);
    setError('');
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-brand-50 via-white to-brand-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-8">
        {/* Brand Logo & Header */}
        <div className="text-center mb-8">
          <div className="inline-flex p-3 rounded-2xl bg-brand-200 text-slate-900 shadow-lg shadow-brand-500/30 mb-3">
            <Layers className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            SyncSphere Collab
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-Time CRDT Documents & Whiteboard Suite
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-4 p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs rounded-xl">
            {error}
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => window.setTimeout(() => setShowSuggestions(false), 150)}
              autoComplete="username"
              required
              placeholder="you@example.com"
              className="w-full text-sm bg-brand-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 outline-none focus:border-brand-500 text-slate-900 dark:text-white transition"
            />
            {showSuggestions && (
              <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-800">
                {demoAccounts
                  .filter((account) =>
                    account.email.toLowerCase().includes(email.toLowerCase())
                  )
                  .map((account) => (
                    <button
                      type="button"
                      key={account.email}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => handleAccountSuggestion(account)}
                      className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-sm hover:bg-brand-50 dark:hover:bg-slate-700"
                    >
                      <span className="font-medium text-slate-900 dark:text-white">
                        {account.email}
                      </span>
                      <span className="text-xs text-slate-400">
                        {account.name} ({account.role})
                      </span>
                    </button>
                  ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
              placeholder="••••••••"
              className="w-full text-sm bg-brand-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 outline-none focus:border-brand-500 text-slate-900 dark:text-white transition"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-brand-200 hover:bg-brand-100 text-slate-900 font-semibold text-sm rounded-xl shadow-md transition disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                <span>Sign In</span>
              </>
            )}
          </button>
        </form>

        {/* Footer Link */}
        <p className="mt-6 text-center text-xs text-slate-500">
          Don't have an account?{' '}
          <button
            onClick={onNavigateRegister}
            className="text-slate-900 dark:text-brand-50 font-semibold hover:underline"
          >
            Create an Account
          </button>
        </p>
      </div>
    </div>
  );
}
