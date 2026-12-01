import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import api from '../services/api';

export default function CreatePoll() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('General');
  const [options, setOptions] = useState(['', '']);
  const [deadlineAt, setDeadlineAt] = useState(() => {
    const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 16);
  });
  const [duplicateVotePolicy, setDuplicateVotePolicy] = useState('browser');
  const [resultsPublic, setResultsPublic] = useState(true);
  const [autoEmailOnPublish, setAutoEmailOnPublish] = useState(true);
  const [autoEmailOnClose, setAutoEmailOnClose] = useState(false);
  const [publishNow, setPublishNow] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const addOption = () => setOptions([...options, '']);
  const removeOption = (idx) => setOptions(options.filter((_, i) => i !== idx));
  const updateOption = (idx, val) => setOptions(options.map((o, i) => (i === idx ? val : o)));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const cleanOptions = options.map((o) => o.trim()).filter(Boolean);
    if (cleanOptions.length < 2) {
      setError('Please provide at least 2 options.');
      return;
    }

    setSaving(true);
    try {
      await api.post('/polls', {
        title,
        description,
        category,
        options: cleanOptions,
        deadlineAt: new Date(deadlineAt).toISOString(),
        duplicateVotePolicy,
        resultsPublic,
        autoEmailOnPublish,
        autoEmailOnClose,
        status: publishNow ? 'published' : 'draft',
      });
      navigate('/admin/polls');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create poll');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Create Poll</h1>

      {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-5 rounded-xl border border-slate-200 bg-white p-6">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Poll Title</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Team Lunch Venue This Friday"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Description (Optional)</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Category</label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Deadline</label>
            <input
              type="datetime-local"
              required
              value={deadlineAt}
              onChange={(e) => setDeadlineAt(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">Options</label>
          <div className="space-y-2">
            {options.map((opt, idx) => (
              <div key={idx} className="flex gap-2">
                <input
                  type="text"
                  required
                  value={opt}
                  onChange={(e) => updateOption(idx, e.target.value)}
                  placeholder={`Option ${idx + 1}`}
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
                {options.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removeOption(idx)}
                    className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={addOption}
            className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:underline"
          >
            <Plus className="h-4 w-4" /> Add Option
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Duplicate Protection</label>
            <select
              value={duplicateVotePolicy}
              onChange={(e) => setDuplicateVotePolicy(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            >
              <option value="browser">Browser Protection Mode (Recommended)</option>
              <option value="strict_ip">Strict IP Mode</option>
              <option value="admin_override">Admin Override</option>
            </select>
          </div>
        </div>

        <div className="space-y-2 border-t border-slate-100 pt-4 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={resultsPublic} onChange={(e) => setResultsPublic(e.target.checked)} />
            <span>Allow public aggregate results</span>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={publishNow} onChange={(e) => setPublishNow(e.target.checked)} />
            <span>Publish immediately</span>
          </label>
          <label className="flex items-center gap-2 font-medium text-indigo-700">
            <input
              type="checkbox"
              checked={autoEmailOnPublish}
              onChange={(e) => setAutoEmailOnPublish(e.target.checked)}
            />
            <span>Auto-send poll link to employees via Gmail on publish</span>
          </label>
          <label className="flex items-center gap-2 text-slate-700">
            <input
              type="checkbox"
              checked={autoEmailOnClose}
              onChange={(e) => setAutoEmailOnClose(e.target.checked)}
            />
            <span>Auto-send results link via Gmail when poll closes</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {saving ? 'Creating...' : publishNow ? 'Create & Publish Poll' : 'Save Draft'}
        </button>
      </form>
    </div>
  );
}
