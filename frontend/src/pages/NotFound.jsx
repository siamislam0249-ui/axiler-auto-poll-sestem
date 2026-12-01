import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
      <h1 className="text-4xl font-bold text-slate-900">404</h1>
      <p className="mt-2 text-sm text-slate-600">Page not found.</p>
      <Link to="/login" className="mt-4 text-sm font-medium text-indigo-600 hover:underline">
        Go to Admin Login
      </Link>
    </div>
  );
}
