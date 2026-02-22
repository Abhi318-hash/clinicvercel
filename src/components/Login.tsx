import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { clinicId: urlClinicId } = useParams<{ clinicId: string }>();
  const { login } = useAuth();
  const [clinicIdInput, setClinicIdInput] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const activeClinicId = urlClinicId || clinicIdInput;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    const role = await login(password, activeClinicId);
    
    if (role) {
      if (role === 'superadmin') {
         navigate('/super-admin');
      } else if (activeClinicId) {
         navigate(`/admin/${activeClinicId}`);
      } else {
         navigate('/dashboard'); 
      }
    } else {
      setError('Invalid credentials');
    }
  };

  return (
    <main className="bg-slate-50 font-sans flex items-center justify-center min-h-screen">
      <div className="bg-white shadow-md rounded-2xl p-8 max-w-sm w-full text-center">
        <h1 className="text-2xl font-semibold text-slate-800 mb-6">
          {urlClinicId ? `Login to ${urlClinicId}` : 'Admin Login'}
        </h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          {!urlClinicId && (
            <div>
              <input
                type="text"
                value={clinicIdInput}
                onChange={(e) => setClinicIdInput(e.target.value)}
                placeholder="Clinic ID (optional for Super Admin)"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
              />
            </div>
          )}
          <div>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
            />
          </div>
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <button
            type="submit"
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl transition-colors duration-200"
          >
            Login
          </button>
        </form>
        <div className="mt-6">
          <button 
            onClick={() => navigate('/dashboard')}
            className="text-sm text-slate-500 hover:text-slate-700 transition-colors"
          >
            &larr; Back to Dashboard
          </button>
        </div>
      </div>
    </main>
  );
}
