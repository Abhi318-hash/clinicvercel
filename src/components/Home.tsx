import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Home() {
  const [clinicId, setClinicId] = useState('');
  const navigate = useNavigate();

  const handleJoin = (view: 'patient' | 'admin') => {
    if (!clinicId.trim()) return;
    
    const path = view === 'patient' 
      ? `/clinic/${encodeURIComponent(clinicId)}`
      : `/admin/${encodeURIComponent(clinicId)}`;
      
    navigate(path);
  };

  return (
    <main className="bg-slate-50 font-sans flex items-center justify-center min-h-screen">
      <div className="bg-white shadow-md rounded-2xl p-8 max-w-sm w-full text-center">
        <h1 className="text-2xl font-semibold text-slate-800 mb-2">Clinic Tracker</h1>
        <p className="text-slate-500 mb-8">Enter your Clinic ID to get started</p>
        
        <div className="space-y-4">
          <input
            type="text"
            value={clinicId}
            onChange={(e) => setClinicId(e.target.value)}
            placeholder="e.g., downtown-sf"
            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all text-center text-lg"
          />
          
          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              onClick={() => handleJoin('patient')}
              disabled={!clinicId.trim()}
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-3 rounded-xl transition-colors duration-200 disabled:opacity-50"
            >
              Patient View
            </button>
            <button
              onClick={() => handleJoin('admin')}
              disabled={!clinicId.trim()}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-xl transition-colors duration-200 disabled:opacity-50"
            >
              Admin View
            </button>
          </div>
          
          <div className="pt-4 border-t border-slate-100 mt-6">
            <button
              onClick={() => navigate('/dashboard')}
              className="w-full text-slate-500 hover:text-indigo-600 font-medium text-sm transition-colors"
            >
              View All Clinics Dashboard
            </button>
            <button
              onClick={() => navigate('/login')}
              className="w-full text-slate-400 hover:text-slate-600 font-medium text-xs transition-colors mt-4"
            >
              Super Admin Login
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
