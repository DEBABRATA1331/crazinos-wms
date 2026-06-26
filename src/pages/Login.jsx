import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Eye, EyeOff, LogIn, Loader2, Shield } from 'lucide-react';
import { DEMO_USERS } from '@/lib/constants';

export default function Login() {
  const { login, loading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await login(form.email, form.password);
      navigate('/');
    } catch (err) {
      setError(err.message);
    }
  };

  const quickLogin = (user) => {
    setForm({ email: user.Email, password: user.Password });
  };

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-gray-950 via-[#1A0008] to-gray-950">
      {/* Left panel */}
      <div className="hidden lg:flex flex-col justify-between flex-1 p-12 relative overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -left-20 w-80 h-80 rounded-full bg-brand-red/10 blur-3xl" />
          <div className="absolute bottom-0 right-0 w-96 h-96 rounded-full bg-brand-gold/5 blur-3xl" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full border border-white/5" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] rounded-full border border-white/5" />
        </div>

        {/* Logo */}
        <div className="flex items-center gap-3 relative z-10">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-brand-red to-brand-red-dark flex items-center justify-center shadow-brand">
            <span className="text-white font-black text-2xl font-heading">C</span>
          </div>
          <div>
            <h1 className="font-heading font-black text-2xl bg-gradient-to-r from-brand-gold to-yellow-300 bg-clip-text text-transparent">
              CRAZiNOS
            </h1>
            <p className="text-xs text-white/40 -mt-0.5">STEM Products Division</p>
          </div>
        </div>

        {/* Hero */}
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-red/20 border border-brand-red/30 mb-6">
            <div className="w-1.5 h-1.5 rounded-full bg-brand-red animate-pulse" />
            <span className="text-brand-gold text-xs font-semibold">Enterprise WMS Platform</span>
          </div>
          <h2 className="text-5xl font-heading font-black text-white leading-tight mb-4">
            Warehouse <br />
            <span className="gradient-text">Intelligence</span><br />
            Redefined
          </h2>
          <p className="text-white/50 text-lg max-w-md leading-relaxed">
            Complete inventory management, real-time tracking, and powerful analytics — built for STEM excellence.
          </p>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-6 mt-10">
            {[
              { label: 'Products', value: '500+' },
              { label: 'Daily Orders', value: '1,200+' },
              { label: 'Accuracy', value: '99.9%' },
            ].map(stat => (
              <div key={stat.label} className="border border-white/8 rounded-2xl p-4 bg-white/3 backdrop-blur-sm">
                <p className="text-2xl font-black font-heading text-white">{stat.value}</p>
                <p className="text-white/40 text-sm">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <p className="text-white/20 text-sm relative z-10">© 2025 CRAZiNOS. All rights reserved.</p>
      </div>

      {/* Right panel - Login form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12 lg:max-w-md">
        <div className="w-full max-w-sm">
          {/* Mobile logo */}
          <div className="flex items-center gap-3 mb-8 lg:hidden">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-red to-brand-red-dark flex items-center justify-center">
              <span className="text-white font-black text-xl font-heading">C</span>
            </div>
            <h1 className="font-heading font-black text-xl text-white">CRAZiNOS WMS</h1>
          </div>

          <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-glass">
            <div className="mb-8">
              <h2 className="text-2xl font-heading font-bold text-white mb-1">Welcome back</h2>
              <p className="text-white/50 text-sm">Sign in to your WMS account</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-white/60 mb-2 uppercase tracking-wide">
                  Email Address
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                  placeholder="your@email.com"
                  required
                  className="w-full bg-white/8 border border-white/12 rounded-xl px-4 py-3 text-white placeholder:text-white/30 text-sm outline-none focus:border-brand-red focus:ring-2 focus:ring-brand-red/20 transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-white/60 mb-2 uppercase tracking-wide">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={form.password}
                    onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                    placeholder="••••••••"
                    required
                    className="w-full bg-white/8 border border-white/12 rounded-xl px-4 py-3 pr-12 text-white placeholder:text-white/30 text-sm outline-none focus:border-brand-red focus:ring-2 focus:ring-brand-red/20 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70 transition-colors"
                  >
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-2 bg-red-500/15 border border-red-500/30 rounded-xl px-4 py-3">
                  <Shield size={15} className="text-red-400 flex-shrink-0" />
                  <p className="text-red-400 text-sm">{error}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full btn btn-primary btn-lg rounded-xl gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <><Loader2 size={18} className="animate-spin" /> Signing in…</>
                ) : (
                  <><LogIn size={18} /> Sign In</>
                )}
              </button>
            </form>

            {/* Demo users */}
            <div className="mt-6 pt-6 border-t border-white/8">
              <p className="text-xs text-white/30 text-center mb-3 font-medium">DEMO ACCOUNTS</p>
              <div className="space-y-2">
                {DEMO_USERS.map(u => (
                  <button
                    key={u.UserID}
                    onClick={() => quickLogin(u)}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white/5 border border-white/8 hover:bg-white/10 hover:border-brand-red/30 transition-all text-left"
                  >
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-brand-red/60 to-brand-gold/60 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                      {u.Name[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-white/80 text-xs font-semibold truncate">{u.Role}</p>
                      <p className="text-white/30 text-xs truncate">{u.Email}</p>
                    </div>
                    <span className="text-white/20 text-xs">••••••••</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
