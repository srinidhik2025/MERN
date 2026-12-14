import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles, KeyRound } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { Button, Card, Input, Label } from '../components/ui';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [step, setStep] = useState('request');
  const [devTokenHint, setDevTokenHint] = useState('');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleRequest = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      if (res.data.data?.devResetToken) {
        setDevTokenHint(res.data.data.devResetToken);
        setToken(res.data.data.devResetToken);
      }
      toast({ title: 'Reset token generated', description: res.data.message, type: 'success' });
      setStep('reset');
    } catch (err) {
      toast({ title: 'Request failed', description: err.message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token, newPassword });
      toast({ title: 'Password reset successful', description: 'Please log in with your new password.', type: 'success' });
      navigate('/login');
    } catch (err) {
      toast({ title: 'Reset failed', description: err.message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen gradient-soft flex flex-col justify-center py-12 px-4">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl gradient-brand text-white">
            <Sparkles className="h-5 w-5" />
          </div>
          <span className="text-2xl font-extrabold text-slate-900">SkillSwap</span>
        </Link>
        <h2 className="mt-4 text-2xl font-bold text-slate-900">Reset your password</h2>
      </div>

      <Card className="mt-8 sm:mx-auto sm:w-full sm:max-w-md p-6 sm:p-8">
        {step === 'request' ? (
          <form onSubmit={handleRequest} className="space-y-4">
            <div>
              <Label>Registered Email Address</Label>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@college.edu"
              />
            </div>
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? 'Generating token...' : 'Send Reset Instructions'}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleReset} className="space-y-4">
            {devTokenHint && (
              <div className="rounded-xl bg-indigo-50 border border-indigo-200 p-3 text-xs text-indigo-800">
                <p className="font-semibold">Development Reset Token (auto-filled):</p>
                <p className="break-all mt-1 font-mono">{devTokenHint}</p>
              </div>
            )}
            <div>
              <Label>Reset Token</Label>
              <Input required value={token} onChange={(e) => setToken(e.target.value)} />
            </div>
            <div>
              <Label>New Password (min 8 chars)</Label>
              <Input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={loading} className="w-full">
              <KeyRound className="h-4 w-4" />
              {loading ? 'Updating...' : 'Update Password'}
            </Button>
          </form>
        )}

        <p className="mt-5 text-center text-sm text-slate-500">
          Remembered your password?{' '}
          <Link to="/login" className="font-semibold text-indigo-600 hover:underline">
            Back to login
          </Link>
        </p>
      </Card>
    </div>
  );
}
