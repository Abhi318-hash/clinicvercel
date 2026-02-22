import { useState, useEffect, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';

export default function PatientView() {
  const { clinicId } = useParams<{ clinicId: string }>();
  const [count, setCount] = useState(0);
  const ws = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!clinicId) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}`;

    ws.current = new WebSocket(wsUrl);

    ws.current.onopen = () => {
      console.log('WebSocket connected');
      ws.current?.send(JSON.stringify({ type: 'join', clinicId }));
    };
    ws.current.onclose = () => console.log('WebSocket disconnected');
    ws.current.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'update') {
        setCount(data.count);
      }
    };

    return () => {
      ws.current?.close();
    };
  }, []);

  return (
    <main className="bg-slate-50 font-sans flex items-center justify-center min-h-screen">
      <div className="bg-white shadow-md rounded-2xl p-8 max-w-sm w-full text-center">
        <h1 className="text-2xl font-semibold text-slate-800 mb-2">Live Patient Count</h1>
        <p className="text-slate-500 mb-6">Clinic: <span className="font-medium text-slate-700">{clinicId}</span></p>
        <div className="bg-slate-100 rounded-xl p-6">
          <p id="patient-count" className="text-8xl font-bold text-slate-900 tracking-tight">{count}</p>
        </div>
        <div className="mt-6 flex justify-between items-center">
          <Link to="/dashboard" className="text-sm text-slate-500 hover:text-slate-700 transition-colors">
            &larr; Dashboard
          </Link>
          <Link to={`/admin/${clinicId}`} className="text-sm text-slate-500 hover:text-slate-700 transition-colors">
            Admin View
          </Link>
        </div>
      </div>
    </main>
  );
}
