import { Outlet } from 'react-router-dom';
import { BarChart3 } from 'lucide-react';

export default function PublicLayout() {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-4">
          <BarChart3 className="h-6 w-6 text-indigo-600" />
          <span className="text-lg font-bold text-slate-900">Axiler Poll</span>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
