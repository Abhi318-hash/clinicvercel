import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

interface ClinicData {
  id: string;
  count: number;
}

export default function Dashboard() {
  const [clinics, setClinics] = useState<ClinicData[]>([]);
  const ws = useRef<WebSocket | null>(null);

  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}`;

    ws.current = new WebSocket(wsUrl);

    ws.current.onopen = () => {
      console.log('Connected to dashboard');
      ws.current?.send(JSON.stringify({ type: 'join_dashboard' }));
    };

    ws.current.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'dashboard_init') {
        setClinics(data.clinics);
      } else if (data.type === 'dashboard_update') {
        setClinics(prev => {
          const index = prev.findIndex(c => c.id === data.clinicId);
          if (index === -1) {
            return [...prev, { id: data.clinicId, count: data.count }];
          }
          const newClinics = [...prev];
          newClinics[index] = { ...newClinics[index], count: data.count };
          return newClinics;
        });
      }
    };

    return () => ws.current?.close();
  }, []);

  return (
    <main className="bg-slate-50 font-sans min-h-screen p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-slate-800">Clinic Dashboard</h1>
          <Link to="/" className="text-indigo-600 hover:text-indigo-800 font-medium">
            &larr; Back to Home
          </Link>
        </div>

        {clinics.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center shadow-sm">
            <p className="text-slate-500 text-lg">No active clinics found.</p>
            <p className="text-slate-400 mt-2">Start a clinic session to see it here.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {clinics.map((clinic) => (
              <div key={clinic.id} className="bg-white rounded-2xl shadow-sm p-6 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-4">
                  <h2 className="text-xl font-semibold text-slate-800 truncate" title={clinic.id}>
                    {clinic.id}
                  </h2>
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                    clinic.count > 10 ? 'bg-red-100 text-red-700' : 
                    clinic.count > 5 ? 'bg-yellow-100 text-yellow-700' : 
                    'bg-green-100 text-green-700'
                  }`}>
                    {clinic.count > 10 ? 'BUSY' : clinic.count > 5 ? 'MODERATE' : 'QUIET'}
                  </span>
                </div>
                
                <div className="bg-slate-50 rounded-xl p-4 mb-6 text-center">
                  <p className="text-4xl font-bold text-slate-900">{clinic.count}</p>
                  <p className="text-xs text-slate-500 uppercase tracking-wide mt-1">Patients Waiting</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Link 
                    to={`/clinic/${encodeURIComponent(clinic.id)}`}
                    className="block w-full text-center py-2 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-medium transition-colors"
                  >
                    View
                  </Link>
                  <Link 
                    to={`/admin/${encodeURIComponent(clinic.id)}`}
                    className="block w-full text-center py-2 px-4 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-sm font-medium transition-colors"
                  >
                    Manage
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
