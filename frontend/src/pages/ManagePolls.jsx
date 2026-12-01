import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, ExternalLink, Lock, Play } from 'lucide-react';
import api from '../services/api';

export default function ManagePolls() {
  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState(null);
  const [banner, setBanner] = useState('');

  const loadPolls = () => {
    api
      .get('/polls')
      .then((res) => setPolls(res.data.polls || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadPolls();
  }, []);

  const copyLink = (poll) => {
    const url = `${window.location.origin}/vote/${poll.slug}`;
    navigator.clipboard.writeText(url);
    setCopiedId(poll._id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handlePublish = async (id) => {
    const res = await api.post(`/polls/${id}/publish`);
    if (res.data.emailResult?.sent) {
      setBanner(`Poll published! Gmail sent to ${res.data.emailResult.sent} employees.`);
    } else if (res.data.emailResult?.reason) {
      setBanner(`Poll published. Gmail skipped: ${res.data.emailResult.reason}`);
    }
    loadPolls();
  };

  const handleClose = async (id) => {
    await api.post(`/polls/${id}/close`);
    loadPolls();
  };

  const handleDuplicate = async (id) => {
    await api.post(`/polls/${id}/duplicate`);
    loadPolls();
  };

  if (loading) return <div className="text-slate-500">Loading polls...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Manage Polls</h1>
        <Link
          to="/admin/polls/new"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          + New Poll
        </Link>
      </div>

      {banner && <div className="rounded-lg bg-indigo-50 p-3 text-sm text-indigo-800">{banner}</div>}

      <div className="space-y-3">
        {polls.map((poll) => {
          const totalVotes = (poll.options || []).reduce((s, o) => s + (o.votesCount || 0), 0);
          return (
            <div
              key={poll._id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-semibold text-slate-900">{poll.title}</h2>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                    {poll.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Deadline: {new Date(poll.deadlineAt).toLocaleString()} • {totalVotes} votes
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => copyLink(poll)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  {copiedId === poll._id ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedId === poll._id ? 'Copied!' : 'Copy Link'}
                </button>

                {poll.status === 'draft' && (
                  <button
                    onClick={() => handlePublish(poll._id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                  >
                    <Play className="h-3.5 w-3.5" /> Publish
                  </button>
                )}

                {poll.status === 'published' && (
                  <button
                    onClick={() => handleClose(poll._id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-700"
                  >
                    <Lock className="h-3.5 w-3.5" /> Close
                  </button>
                )}

                <button
                  onClick={() => handleDuplicate(poll._id)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Duplicate
                </button>

                <Link
                  to={`/results/${poll.slug}`}
                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
                >
                  Results <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
            </div>
          );
        })}

        {polls.length === 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            No polls yet. Create your first poll!
          </div>
        )}
      </div>
    </div>
  );
}
