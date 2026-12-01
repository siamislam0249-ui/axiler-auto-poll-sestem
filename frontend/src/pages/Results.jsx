import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from '../services/api';

export default function Results() {
  const { slug } = useParams();
  const [poll, setPoll] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/public/polls/${slug}/results`)
      .then((res) => setPoll(res.data.poll))
      .catch((err) => setError(err.response?.data?.message || 'Unable to load results'))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <div className="text-center text-slate-500">Loading results...</div>;
  if (error || !poll) return <div className="rounded-xl bg-white p-6 text-center text-red-600">{error}</div>;

  return (
    <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
          {poll.status} • {poll.totalVotes} total votes
        </span>
        <h1 className="mt-3 text-2xl font-bold text-slate-900">{poll.title}</h1>
        {poll.description && <p className="mt-1 text-sm text-slate-600">{poll.description}</p>}
      </div>

      <div className="space-y-3">
        {poll.options.map((opt) => (
          <div key={opt._id} className="space-y-1">
            <div className="flex justify-between text-sm font-medium text-slate-800">
              <span>{opt.text}</span>
              <span>
                {opt.votesCount} ({opt.percentage}%)
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all"
                style={{ width: `${opt.percentage}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="h-64 pt-4">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={poll.options}>
            <XAxis dataKey="text" tick={{ fontSize: 12 }} />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="votesCount" fill="#4f46e5" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
