import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Sparkles, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button, Card, Input, Label, Select } from '../components/ui';

const registerSchema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters'),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  college: z.string().optional(),
  location: z.string().optional(),
  experienceLevel: z.enum(['Beginner', 'Intermediate', 'Advanced', 'Expert']),
  teachSkill: z.string().optional(),
  learnSkill: z.string().optional(),
});

export default function RegisterPage() {
  const { register: registerUser } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { experienceLevel: 'Intermediate' },
  });

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      const payload = {
        fullName: values.fullName,
        email: values.email,
        password: values.password,
        college: values.college || '',
        location: values.location || '',
        experienceLevel: values.experienceLevel,
        skillsToTeach: values.teachSkill
          ? [{ name: values.teachSkill, category: 'Programming & Tech', proficiency: values.experienceLevel }]
          : [],
        skillsToLearn: values.learnSkill
          ? [{ name: values.learnSkill, category: 'UI/UX & Design', targetLevel: 'Intermediate' }]
          : [],
      };
      await registerUser(payload);
      toast({ title: 'Welcome to SkillSwap!', description: 'Your account is ready.', type: 'success' });
      navigate('/dashboard');
    } catch (err) {
      toast({ title: 'Registration failed', description: err.message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen gradient-soft flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-lg text-center">
        <Link to="/" className="inline-flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl gradient-brand text-white shadow">
            <Sparkles className="h-5 w-5" />
          </div>
          <span className="text-2xl font-extrabold text-slate-900">
            Skill<span className="text-indigo-600">Swap</span>
          </span>
        </Link>
        <h2 className="mt-4 text-2xl font-bold text-slate-900">Create your SkillSwap profile</h2>
        <p className="mt-1 text-sm text-slate-500">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-indigo-600 hover:underline">
            Sign in here
          </Link>
        </p>
      </div>

      <Card className="mt-8 sm:mx-auto sm:w-full sm:max-w-lg p-6 sm:p-8">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label>Full Name</Label>
              <Input placeholder="Srinidhi R" error={errors.fullName?.message} {...register('fullName')} />
            </div>
            <div>
              <Label>Email Address</Label>
              <Input type="email" placeholder="srinidhi@college.edu" error={errors.email?.message} {...register('email')} />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label>Password (8+ chars)</Label>
              <Input type="password" placeholder="••••••••" error={errors.password?.message} {...register('password')} />
            </div>
            <div>
              <Label>Experience Level</Label>
              <Select {...register('experienceLevel')}>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
                <option value="Expert">Expert</option>
              </Select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label>College / Organization</Label>
              <Input placeholder="SECE" {...register('college')} />
            </div>
            <div>
              <Label>Location</Label>
              <Input placeholder="Coimbatore, IN" {...register('location')} />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div>
              <Label>Skill You Can Teach</Label>
              <Input placeholder="e.g., Python" {...register('teachSkill')} />
            </div>
            <div>
              <Label>Skill You Want to Learn</Label>
              <Input placeholder="e.g., UI/UX Design" {...register('learnSkill')} />
            </div>
          </div>

          <Button type="submit" disabled={submitting} className="w-full py-2.5">
            {submitting ? 'Creating Account...' : 'Join SkillSwap'}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>
      </Card>
    </div>
  );
}
