import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Shield, ArrowRight, Users, Baby } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const inputClass =
  'w-full bg-input border border-border rounded-xl px-4 py-3 text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 text-base';

export default function Login() {
  const [mode, setMode] = useState('landing'); // landing | login | register-info | register-role | otp
  const [role, setRole] = useState(null); // 'parent' | 'child'

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Register fields
  const [fullName, setFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [regError, setRegError] = useState('');
  const [regLoading, setRegLoading] = useState(false);

  // OTP
  const [otpCode, setOtpCode] = useState('');
  const [otpError, setOtpError] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      await base44.auth.loginViaEmailPassword(loginEmail, loginPassword);
      window.location.href = '/';
    } catch (err) {
      setLoginError(err.message || 'Invalid email or password');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegisterInfo = (e) => {
    e.preventDefault();
    setRegError('');
    if (!fullName.trim()) { setRegError('Full name is required.'); return; }
    if (!/\S+@\S+\.\S+/.test(regEmail)) { setRegError('Please enter a valid email.'); return; }
    if (regPassword.length < 6) { setRegError('Password must be at least 6 characters.'); return; }
    if (regPassword !== regConfirm) { setRegError('Passwords do not match.'); return; }
    setMode('register-role');
  };

  const handleRegister = async (selectedRole) => {
    setRole(selectedRole);
    setRegLoading(true);
    setRegError('');
    try {
      await base44.auth.register({ email: regEmail, password: regPassword, full_name: fullName });
      setMode('otp');
    } catch (err) {
      setRegError(err.message || 'Registration failed. Please try again.');
      setMode('register-role');
    } finally {
      setRegLoading(false);
    }
  };

  const handleOtp = async (e) => {
    e.preventDefault();
    setOtpError('');
    setOtpLoading(true);
    try {
      const res = await base44.auth.verifyOtp({ email: regEmail, otpCode });
      base44.auth.setToken(res.access_token);
      if (role === 'child') {
        window.location.href = '/join';
      } else {
        window.location.href = '/';
      }
    } catch (err) {
      setOtpError(err.message || 'Invalid code. Please try again.');
    } finally {
      setOtpLoading(false);
    }
  };

  const resendOtp = async () => {
    await base44.auth.resendOtp(regEmail);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
      <AnimatePresence mode="wait">

        {/* LANDING */}
        {mode === 'landing' && (
          <motion.div
            key="landing"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="w-full max-w-sm"
          >
            <div className="text-center mb-12">
              <div className="w-20 h-20 rounded-3xl bg-primary/10 flex items-center justify-center mx-auto mb-5 teal-glow">
                <Shield size={40} className="text-primary" />
              </div>
              <h1 className="text-4xl font-bold font-heading text-foreground">SafeTrace</h1>
              <p className="text-muted-foreground mt-2">Connected. Transparent. Safe.</p>
            </div>
            <div className="space-y-3">
              <button
                onClick={() => setMode('register-info')}
                className="w-full p-5 rounded-2xl bg-primary/10 border border-primary/30 hover:bg-primary/15 transition-all duration-200 text-left group"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-foreground text-base">Create Account</p>
                    <p className="text-muted-foreground text-sm mt-0.5">New to SafeTrace? Get started</p>
                  </div>
                  <ArrowRight size={18} className="text-primary group-hover:translate-x-1 transition-transform" />
                </div>
              </button>
              <button
                onClick={() => setMode('login')}
                className="w-full p-5 rounded-2xl bg-secondary/50 border border-border hover:bg-secondary transition-all duration-200 text-left group"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-foreground text-base">Log In</p>
                    <p className="text-muted-foreground text-sm mt-0.5">Welcome back</p>
                  </div>
                  <ArrowRight size={18} className="text-muted-foreground group-hover:translate-x-1 transition-transform" />
                </div>
              </button>
            </div>
          </motion.div>
        )}

        {/* LOGIN */}
        {mode === 'login' && (
          <motion.div
            key="login"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            className="w-full max-w-sm"
          >
            <div className="text-center mb-8">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4 teal-glow">
                <Shield size={28} className="text-primary" />
              </div>
              <h2 className="text-2xl font-bold font-heading text-foreground">Welcome back</h2>
              <p className="text-muted-foreground text-sm mt-1">Log in to your account</p>
            </div>
            <form onSubmit={handleLogin} className="space-y-4">
              <input
                type="email"
                placeholder="Email"
                value={loginEmail}
                onChange={e => setLoginEmail(e.target.value)}
                required
                className={inputClass}
              />
              <input
                type="password"
                placeholder="Password"
                value={loginPassword}
                onChange={e => setLoginPassword(e.target.value)}
                required
                className={inputClass}
              />
              {loginError && <p className="text-destructive text-sm">{loginError}</p>}
              <button
                type="submit"
                disabled={loginLoading}
                className="w-full py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-all disabled:opacity-50"
              >
                {loginLoading ? 'Logging in...' : 'Log In'}
              </button>
              <div className="text-center">
                <Link to="/forgot-password" className="text-sm text-muted-foreground hover:text-primary transition-colors">
                  Forgot password?
                </Link>
              </div>
            </form>
            <button onClick={() => setMode('landing')} className="mt-6 text-sm text-muted-foreground hover:text-foreground w-full text-center">
              ← Back
            </button>
          </motion.div>
        )}

        {/* REGISTER — INFO */}
        {mode === 'register-info' && (
          <motion.div
            key="register-info"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            className="w-full max-w-sm"
          >
            <div className="text-center mb-8">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4 teal-glow">
                <Shield size={28} className="text-primary" />
              </div>
              <h2 className="text-2xl font-bold font-heading text-foreground">Create Account</h2>
              <p className="text-muted-foreground text-sm mt-1">Step 1 of 2 — Your details</p>
            </div>
            <form onSubmit={handleRegisterInfo} className="space-y-4">
              <input
                type="text"
                placeholder="Full Name"
                value={fullName}
                onChange={e => setFullName(e.target.value)}
                required
                className={inputClass}
              />
              <input
                type="email"
                placeholder="Email"
                value={regEmail}
                onChange={e => setRegEmail(e.target.value)}
                required
                className={inputClass}
              />
              <input
                type="password"
                placeholder="Password"
                value={regPassword}
                onChange={e => setRegPassword(e.target.value)}
                required
                className={inputClass}
              />
              <input
                type="password"
                placeholder="Confirm Password"
                value={regConfirm}
                onChange={e => setRegConfirm(e.target.value)}
                required
                className={inputClass}
              />
              {regError && <p className="text-destructive text-sm">{regError}</p>}
              <button
                type="submit"
                className="w-full py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-all"
              >
                Continue
              </button>
            </form>
            <button onClick={() => setMode('landing')} className="mt-6 text-sm text-muted-foreground hover:text-foreground w-full text-center">
              ← Back
            </button>
          </motion.div>
        )}

        {/* REGISTER — ROLE PICKER */}
        {mode === 'register-role' && (
          <motion.div
            key="register-role"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            className="w-full max-w-sm"
          >
            <div className="text-center mb-8">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4 teal-glow">
                <Shield size={28} className="text-primary" />
              </div>
              <h2 className="text-2xl font-bold font-heading text-foreground">Who are you?</h2>
              <p className="text-muted-foreground text-sm mt-1">Step 2 of 2 — Choose your role</p>
            </div>
            <div className="space-y-3">
              <button
                onClick={() => handleRegister('parent')}
                disabled={regLoading}
                className="w-full p-5 rounded-2xl bg-primary/10 border border-primary/30 hover:bg-primary/15 transition-all duration-200 text-left group disabled:opacity-50"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center flex-shrink-0">
                    <Users size={20} className="text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold text-foreground text-base">I'm a Parent</p>
                    <p className="text-muted-foreground text-sm mt-0.5">Create a family & invite your child</p>
                  </div>
                </div>
              </button>
              <button
                onClick={() => handleRegister('child')}
                disabled={regLoading}
                className="w-full p-5 rounded-2xl bg-secondary/50 border border-border hover:bg-secondary transition-all duration-200 text-left group disabled:opacity-50"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center flex-shrink-0">
                    <Baby size={20} className="text-muted-foreground" />
                  </div>
                  <div>
                    <p className="font-semibold text-foreground text-base">I'm a Child / Young Adult</p>
                    <p className="text-muted-foreground text-sm mt-0.5">Join with a parent's invite code</p>
                  </div>
                </div>
              </button>
            </div>
            {regLoading && <p className="text-center text-muted-foreground text-sm mt-4">Creating account...</p>}
            {regError && <p className="text-destructive text-sm mt-3 text-center">{regError}</p>}
            <button onClick={() => setMode('register-info')} className="mt-6 text-sm text-muted-foreground hover:text-foreground w-full text-center">
              ← Back
            </button>
          </motion.div>
        )}

        {/* OTP */}
        {mode === 'otp' && (
          <motion.div
            key="otp"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            className="w-full max-w-sm"
          >
            <div className="text-center mb-8">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4 teal-glow">
                <Shield size={28} className="text-primary" />
              </div>
              <h2 className="text-2xl font-bold font-heading text-foreground">Verify Email</h2>
              <p className="text-muted-foreground text-sm mt-1">We sent a code to <span className="text-foreground">{regEmail}</span></p>
            </div>
            <form onSubmit={handleOtp} className="space-y-4">
              <input
                type="text"
                placeholder="Enter verification code"
                value={otpCode}
                onChange={e => setOtpCode(e.target.value)}
                required
                maxLength={8}
                className={`${inputClass} text-center text-2xl tracking-widest font-mono`}
                autoFocus
              />
              {otpError && <p className="text-destructive text-sm">{otpError}</p>}
              <button
                type="submit"
                disabled={otpLoading}
                className="w-full py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-all disabled:opacity-50"
              >
                {otpLoading ? 'Verifying...' : 'Verify & Continue'}
              </button>
              <button type="button" onClick={resendOtp} className="w-full text-sm text-muted-foreground hover:text-primary transition-colors text-center">
                Resend code
              </button>
            </form>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
}