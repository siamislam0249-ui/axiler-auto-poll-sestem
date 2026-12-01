import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, CheckCircle2, Users, Vote } from 'lucide-react';
import api from '../services/api';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/polls/dashboard/stats')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-slate-500">Loading dashboard...</div>;

  const stats = data?.stats || {};
  const cards = [
    { label: 'Active Employees', value: stats.activeEmployees ?? 0, icon: Users, color: 'text-blue-600 bg-blue-50' },
    { label: 'Total Polls', value: stats.totalPolls ?? 0, icon: Vote, color: 'text-indigo-600 bg-indigo-50' },
    { label: 'Active Polls', value: stats.activePolls ?? 0, icon: Activity, color: 'text-emerald-600 bg-emerald-50' },
    { label: 'Total Votes Cast', value: stats.totalVotes ?? 0, icon: CheckCircle2, color: 'text-amber-600 bg-amber-50' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <Link
          to="/admin/polls/new"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          + Create Poll
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-500">{c.label}</span>
                <span className={`rounded-lg p-2 ${c.color}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-3 text-3xl font-bold text-slate-900">{c.value}</div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 text-base font-semibold text-slate-900">Recent Polls</h2>
          <div className="space-y-3">
            {(data?.recentPolls || []).map((p) => (
              <div key={p._id} className="flex items-center justify-between border-b border-slate-100 pb-2 last:border-none">
                <div>
                  <div className="font-medium text-slate-800">{p.title}</div>
                  <div className="text-xs text-slate-500">Status: {p.status}</div>
                </div>
                <Link to={`/results/${p.slug}`} className="text-xs font-medium text-indigo-600 hover:underline">
                  View Results
                </Link>
              </div>
            ))}
            {(!data?.recentPolls || data.recentPolls.length === 0) && (
              <p className="text-sm text-slate-500">No polls created yet.</p>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 text-base font-semibold text-slate-900">Recent Activity</h2>
          <div className="space-y-3">
            {(data?.recentLogs || []).map((log) => (
              <div key={log._id} className="border-b border-slate-100 pb-2 text-sm last:border-none">
                <span className="font-medium text-slate-800">{log.action}</span>
                <p className="text-xs text-slate-500">{log.details}</p>
              </div>
            ))}
            {(!data?.recentLogs || data.recentLogs.length === 0) && (
              <p className="text-sm text-slate-500">No activity logged yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
