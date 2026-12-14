import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Sparkles, Lock, Mail, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button, Card, Input, Label } from '../components/ui';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export default function LoginPage() {
  const { login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({ resolver: zodResolver(loginSchema) });

  const from = location.state?.from?.pathname || '/dashboard';

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      const user = await login(values);
      toast({ title: `Welcome back, ${user.fullName}!`, type: 'success' });
      navigate(user.role === 'admin' && from === '/dashboard' ? '/admin' : from, { replace: true });
    } catch (err) {
      toast({ title: 'Login failed', description: err.message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (email, pass) => {
    setValue('email', email);
    setValue('password', pass);
  };

  return (
    <div className="min-h-screen gradient-soft flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl gradient-brand text-white shadow">
            <Sparkles className="h-5 w-5" />
          </div>
          <span className="text-2xl font-extrabold text-slate-900">
            Skill<span className="text-indigo-600">Swap</span>
          </span>
        </Link>
        <h2 className="mt-4 text-2xl font-bold text-slate-900">Sign in to your workspace</h2>
        <p className="mt-1 text-sm text-slate-500">
          Don't have an account?{' '}
          <Link to="/register" className="font-semibold text-indigo-600 hover:text-indigo-700">
            Create one free
          </Link>
        </p>
      </div>

      <Card className="mt-8 sm:mx-auto sm:w-full sm:max-w-md p-6 sm:p-8">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Label htmlFor="email">Email Address</Label>
            <div className="relative">
              <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-3.5" />
              <Input
                id="email"
                type="email"
                placeholder="you@college.edu"
                className="pl-10"
                error={errors.email?.message}
                {...register('email')}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Password</Label>
              <Link to="/forgot-password" className="text-xs font-medium text-indigo-600 hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-3.5" />
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                className="pl-10"
                error={errors.password?.message}
                {...register('password')}
              />
            </div>
          </div>

          <Button type="submit" disabled={submitting} className="w-full py-2.5">
            {submitting ? 'Signing in...' : 'Sign In'}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-100">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
            Quick Demo Accounts
          </p>
          <div className="grid grid-cols-3 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fillDemo('srinidhi@skillswap.edu', 'SkillSwap@2026')}
            >
              Srinidhi
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fillDemo('arun@skillswap.edu', 'SkillSwap@2026')}
            >
              Arun
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fillDemo('admin@skillswap.edu', 'Admin@2026')}
            >
              Admin
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
