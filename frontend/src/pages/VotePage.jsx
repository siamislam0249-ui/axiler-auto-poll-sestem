import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Clock } from 'lucide-react';
import api from '../services/api';
import { useCountdown } from '../hooks/useCountdown';

export default function VotePage() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [selectedOption, setSelectedOption] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [votedNow, setVotedNow] = useState(false);

  useEffect(() => {
    api
      .get(`/public/polls/${slug}`)
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Poll not found'))
      .finally(() => setLoading(false));
  }, [slug]);

  const countdown = useCountdown(data?.poll?.deadlineAt);

  const handleVote = async (e) => {
    e.preventDefault();
    if (!selectedOption) return;
    setSubmitting(true);
    setError('');
    try {
      await api.post(`/public/polls/${slug}/vote`, { optionId: selectedOption });
      setVotedNow(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit vote');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="text-center text-slate-500">Loading poll...</div>;
  if (!data?.poll) return <div className="rounded-xl bg-white p-6 text-center text-red-600">{error || 'Poll not found'}</div>;

  const { poll, hasVoted, isClosed } = data;
  const alreadyVoted = hasVoted || votedNow;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
          {poll.category}
        </span>
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
          <Clock className="h-4 w-4 text-slate-400" />
          {countdown.expired || isClosed ? (
            <span className="text-red-600">Poll Closed</span>
          ) : (
            <span>
              Ends in {countdown.days}d {countdown.hours}h {countdown.minutes}m {countdown.seconds}s
            </span>
          )}
        </div>
      </div>

      <h1 className="text-2xl font-bold text-slate-900">{poll.title}</h1>
      {poll.description && <p className="mt-2 text-sm text-slate-600">{poll.description}</p>}

      {error && <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      {alreadyVoted ? (
        <div className="mt-6 rounded-xl bg-emerald-50 p-6 text-center">
          <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-emerald-600" />
          <h2 className="text-lg font-semibold text-emerald-900">Your vote has been recorded</h2>
          <p className="mt-1 text-sm text-emerald-700">Thank you for participating.</p>
          {poll.resultsPublic && (
            <Link
              to={`/results/${poll.slug}`}
              className="mt-4 inline-block rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              View Aggregate Results
            </Link>
          )}
        </div>
      ) : isClosed || countdown.expired ? (
        <div className="mt-6 rounded-xl bg-slate-100 p-6 text-center">
          <p className="font-medium text-slate-700">This poll is closed and no longer accepting votes.</p>
          {poll.resultsPublic && (
            <Link
              to={`/results/${poll.slug}`}
              className="mt-4 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              View Results
            </Link>
          )}
        </div>
      ) : (
        <form onSubmit={handleVote} className="mt-6 space-y-3">
          {poll.options.map((opt) => (
            <label
              key={opt._id}
              className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition ${
                selectedOption === opt._id
                  ? 'border-indigo-600 bg-indigo-50/50'
                  : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <input
                type="radio"
                name="pollOption"
                value={opt._id}
                checked={selectedOption === opt._id}
                onChange={() => setSelectedOption(opt._id)}
                className="h-4 w-4 text-indigo-600"
              />
              <span className="text-sm font-medium text-slate-800">{opt.text}</span>
            </label>
          ))}

          <button
            type="submit"
            disabled={!selectedOption || submitting}
            className="mt-4 w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Submit Vote'}
          </button>
        </form>
      )}
    </div>
  );
}
