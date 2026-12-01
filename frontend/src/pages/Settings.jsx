import { useEffect, useState } from 'react';
import { Mail, Save } from 'lucide-react';
import api from '../services/api';

export default function Settings() {
  const [settings, setSettings] = useState(null);
  const [testEmail, setTestEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/settings').then((res) => setSettings(res.data.settings));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      const res = await api.put('/settings', settings);
      setSettings(res.data.settings);
      setMessage('Settings saved successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save settings');
    }
  };

  const handleTestGmail = async () => {
    setMessage('');
    setError('');
    try {
      const res = await api.post('/settings/test-gmail', { toEmail: testEmail });
      setMessage(res.data.message);
    } catch (err) {
      setError(err.response?.data?.message || 'Gmail test failed');
    }
  };

  if (!settings) return <div className="text-slate-500">Loading settings...</div>;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Settings & Gmail Auto-Message</h1>

      {message && <div className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{message}</div>}
      {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      <form onSubmit={handleSave} className="space-y-5 rounded-xl border border-slate-200 bg-white p-6">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Organization Name</label>
          <input
            type="text"
            value={settings.organizationName || ''}
            onChange={(e) => setSettings({ ...settings, organizationName: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="border-t border-slate-100 pt-4">
          <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-slate-900">
            <Mail className="h-4 w-4 text-indigo-600" />
            Gmail Auto-Message Templates
          </h2>
          <p className="mb-3 text-xs text-slate-500">
            Supported placeholders: <code>{'{{name}}'}</code>, <code>{'{{title}}'}</code>,{' '}
            <code>{'{{deadline}}'}</code>, <code>{'{{link}}'}</code>, <code>{'{{organization}}'}</code>
          </p>

          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Subject Template</label>
              <input
                type="text"
                value={settings.gmailSubjectTemplate || ''}
                onChange={(e) => setSettings({ ...settings, gmailSubjectTemplate: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Message Body Template</label>
              <textarea
                rows={5}
                value={settings.gmailBodyTemplate || ''}
                onChange={(e) => setSettings({ ...settings, gmailBodyTemplate: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Save className="h-4 w-4" /> Save Settings
        </button>
      </form>

      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="mb-2 text-base font-semibold text-slate-900">Test Gmail Integration</h2>
        <p className="mb-3 text-xs text-slate-500">
          Make sure <code>GMAIL_USER</code> and <code>GMAIL_APP_PASSWORD</code> are set in <code>backend/.env</code>.
        </p>
        <div className="flex gap-2">
          <input
            type="email"
            placeholder="recipient@gmail.com"
            value={testEmail}
            onChange={(e) => setTestEmail(e.target.value)}
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            type="button"
            onClick={handleTestGmail}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Send Test
          </button>
        </div>
      </div>
    </div>
  );
}
