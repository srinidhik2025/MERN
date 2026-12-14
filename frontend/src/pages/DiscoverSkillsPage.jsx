import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, MapPin, Star, Eye, SlidersHorizontal, Users, BookOpen } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { AppLayout } from '../components/layout/AppLayout';
import { PublicNavbar } from '../components/layout/PublicNavbar';
import { Avatar, Badge, Button, Card, EmptyState, Input, Select, Tabs } from '../components/ui';

const CATEGORIES = [
  'All',
  'Programming & Tech',
  'UI/UX & Design',
  'Data Science & AI',
  'Web & Mobile Dev',
  'Business & Marketing',
  'Languages',
  'Music & Arts',
  'Academics & Science',
  'Career & Soft Skills',
  'Other',
];

export default function DiscoverSkillsPage() {
  const { isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [modeTab, setModeTab] = useState('skills');

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [proficiency, setProficiency] = useState('All');
  const [location, setLocation] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  const [skills, setSkills] = useState([]);
  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const fetchDiscovery = async () => {
    setLoading(true);
    try {
      if (modeTab === 'skills') {
        const res = await api.get('/skills', {
          params: { q, category, proficiency, location, sort, page, limit: 9 },
        });
        setSkills(res.data.data.skills || []);
        setMeta(res.data.meta || { page: 1, totalPages: 1, total: 0 });
      } else {
        const res = await api.get('/users', {
          params: { q, location, experienceLevel: proficiency === 'All' ? '' : proficiency, page, limit: 9 },
        });
        setUsers(res.data.data.users || []);
        setMeta(res.data.meta || { page: 1, totalPages: 1, total: 0 });
      }
    } catch {
      // handled gracefully
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDiscovery();
  }, [modeTab, category, proficiency, sort, page]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setSearchParams((prev) => {
      if (q) prev.set('q', q);
      else prev.delete('q');
      return prev;
    });
    fetchDiscovery();
  };

  const content = (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">Discover Skills & Peers</h2>
          <p className="text-sm text-slate-500">
            Search verified peer listings, filter by category, proficiency, and location.
          </p>
        </div>
        <Tabs
          tabs={[
            { id: 'skills', label: 'Skills Catalog' },
            { id: 'users', label: 'Skill Providers' },
          ]}
          activeTab={modeTab}
          onChange={(tab) => {
            setModeTab(tab);
            setPage(1);
          }}
        />
      </div>

      {/* Filters Bar */}
      <Card className="p-4">
        <form onSubmit={handleSearchSubmit} className="grid gap-3 md:grid-cols-12 items-center">
          <div className="md:col-span-4 relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-3.5" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={modeTab === 'skills' ? 'Search Python, Figma, RAG...' : 'Search peer name, college...'}
              className="pl-10"
            />
          </div>

          {modeTab === 'skills' && (
            <div className="md:col-span-3">
              <Select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </div>
          )}

          <div className="md:col-span-2">
            <Select value={proficiency} onChange={(e) => { setProficiency(e.target.value); setPage(1); }}>
              <option value="All">All Levels</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
              <option value="Expert">Expert</option>
            </Select>
          </div>

          <div className="md:col-span-2">
            <Input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location..."
            />
          </div>

          <div className="md:col-span-1">
            <Button type="submit" className="w-full">
              <SlidersHorizontal className="h-4 w-4" />
            </Button>
          </div>
        </form>

        {modeTab === 'skills' && (
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Showing {meta.total} skills</span>
            <div className="flex items-center gap-2">
              <span>Sort by:</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="rounded-lg border border-slate-200 px-2 py-1 text-slate-700"
              >
                <option value="newest">Newest</option>
                <option value="popular">Most Popular</option>
                <option value="title">Alphabetical</option>
              </select>
            </div>
          </div>
        )}
      </Card>

      {/* Results */}
      {loading ? (
        <div className="grid gap-5 md:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <Card key={n} className="h-48 animate-pulse bg-slate-100" />
          ))}
        </div>
      ) : modeTab === 'skills' ? (
        skills.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No skills match your filters"
            description="Try clearing your search query or selecting a broader category."
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {skills.map((skill) => (
              <Link key={skill._id} to={`/skills/${skill._id}`}>
                <Card hover className="h-full p-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={skill.type === 'teach' ? 'indigo' : 'purple'}>
                        {skill.type === 'teach' ? 'Teaches' : 'Wants to Learn'}
                      </Badge>
                      <Badge variant="slate">{skill.proficiency}</Badge>
                    </div>
                    <h3 className="mt-3 text-lg font-bold text-slate-900">{skill.title}</h3>
                    <p className="mt-1.5 text-sm text-slate-600 line-clamp-2">{skill.description}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <Badge variant="violet">{skill.category}</Badge>
                      {skill.location && (
                        <Badge variant="slate">
                          <MapPin className="h-3 w-3" /> {skill.location}
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Avatar name={skill.owner?.fullName} src={skill.owner?.avatar?.url} size="sm" />
                      <div>
                        <p className="text-xs font-semibold text-slate-800">{skill.owner?.fullName}</p>
                        <p className="text-[11px] text-slate-400 flex items-center gap-1">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                          {skill.owner?.averageRating ? skill.owner.averageRating.toFixed(1) : 'New'}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs text-slate-400 flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" /> {skill.views}
                    </span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )
      ) : users.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No skill providers found"
          description="Try broadening your search criteria."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {users.map((u) => (
            <Card key={u._id} hover className="p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-3">
                  <Avatar name={u.fullName} src={u.avatar?.url} size="lg" />
                  <div>
                    <h3 className="font-bold text-slate-900">{u.fullName}</h3>
                    <p className="text-xs text-slate-500">{u.college || u.location || 'SkillSwap Member'}</p>
                    <div className="mt-1 flex items-center gap-1.5 text-xs">
                      <Badge variant="indigo">{u.experienceLevel}</Badge>
                      <span className="text-amber-600 font-semibold flex items-center gap-0.5">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        {u.averageRating ? u.averageRating.toFixed(1) : '5.0'}
                      </span>
                    </div>
                  </div>
                </div>
                <p className="mt-3 text-sm text-slate-600 line-clamp-2">{u.bio || 'Ready to exchange skills.'}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(u.skillsToTeach || []).slice(0, 3).map((s, i) => (
                    <Badge key={i} variant="emerald">Teaches: {s.name}</Badge>
                  ))}
                  {(u.skillsToLearn || []).slice(0, 2).map((s, i) => (
                    <Badge key={i} variant="amber">Learns: {s.name}</Badge>
                  ))}
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex justify-end">
                <Link to="/matches">
                  <Button size="sm" variant="outline">Check Compatibility</Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Pagination */}
      {meta.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </Button>
          <span className="text-sm text-slate-600">
            Page {meta.page} of {meta.totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= meta.totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );

  if (isAuthenticated) {
    return <AppLayout title="Discover Skills">{content}</AppLayout>;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNavbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{content}</main>
    </div>
  );
}
