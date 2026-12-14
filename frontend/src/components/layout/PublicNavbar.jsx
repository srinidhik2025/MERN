import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles, Menu, X, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../ui';

export function PublicNavbar() {
  const { isAuthenticated, user } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl gradient-brand text-white shadow-sm">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <span className="text-xl font-extrabold tracking-tight text-slate-900">
              Skill<span className="text-indigo-600">Swap</span>
            </span>
            <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
              Peer Learning Ecosystem
            </p>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
          <Link to="/discover" className="hover:text-indigo-600 transition">
            Discover Skills
          </Link>
          <a href="/#how-it-works" className="hover:text-indigo-600 transition">
            How It Works
          </a>
          <a href="/#categories" className="hover:text-indigo-600 transition">
            Categories
          </a>
          <a href="/#testimonials" className="hover:text-indigo-600 transition">
            Stories
          </a>
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {isAuthenticated ? (
            <Button onClick={() => navigate('/dashboard')}>
              Go to Dashboard ({user?.fullName?.split(' ')[0]})
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost">Log In</Button>
              </Link>
              <Link to="/register">
                <Button>Get Started Free</Button>
              </Link>
            </>
          )}
        </div>

        <button
          onClick={() => setOpen(!open)}
          className="md:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          aria-label="Toggle Menu"
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-slate-100 bg-white px-4 py-4 space-y-3">
          <Link to="/discover" onClick={() => setOpen(false)} className="block py-2 text-sm font-medium text-slate-700">
            Discover Skills
          </Link>
          <a href="/#how-it-works" onClick={() => setOpen(false)} className="block py-2 text-sm font-medium text-slate-700">
            How It Works
          </a>
          <div className="pt-2 flex flex-col gap-2">
            {isAuthenticated ? (
              <Button onClick={() => navigate('/dashboard')} className="w-full">
                Dashboard
              </Button>
            ) : (
              <>
                <Link to="/login" onClick={() => setOpen(false)}>
                  <Button variant="outline" className="w-full">Log In</Button>
                </Link>
                <Link to="/register" onClick={() => setOpen(false)}>
                  <Button className="w-full">Get Started Free</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
