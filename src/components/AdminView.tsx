import { useState, useEffect, useRef } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function AdminView() {
  const { logout, changePassword } = useAuth();
  const { clinicId } = useParams<{ clinicId: string }>();
  const [count, setCount] = useState(0);
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const ws = useRef<WebSocket | null>(null);
  const navigate = useNavigate();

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

  const sendMessage = (type: 'increment' | 'decrement') => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ type }));
    }
  };

  return (
    <main className="bg-slate-50 font-sans flex items-center justify-center min-h-screen">
      <div className="bg-white shadow-md rounded-2xl p-8 max-w-sm w-full text-center">
        <h1 className="text-2xl font-semibold text-slate-800 mb-2">Admin Control</h1>
        <p className="text-slate-500 mb-6">Clinic: <span className="font-medium text-slate-700">{clinicId}</span></p>
        <div className="bg-slate-100 rounded-xl p-6 mb-6">
          <p id="patient-count" className="text-7xl font-bold text-slate-900 tracking-tight">{count}</p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <button 
            id="decrement-button"
            onClick={() => sendMessage('decrement')} 
            className="bg-red-500 hover:bg-red-600 text-white font-bold py-4 rounded-xl transition-colors duration-200 disabled:bg-red-300"
            disabled={count === 0}
          >
            Decrement
          </button>
          <button 
            id="increment-button"
            onClick={() => sendMessage('increment')} 
            className="bg-green-500 hover:bg-green-600 text-white font-bold py-4 rounded-xl transition-colors duration-200"
          >
            Increment
          </button>
        </div>
        <div className="mt-8 pt-6 border-t border-slate-100">
          <div className="flex justify-between items-center mb-4">
            <button 
              onClick={() => navigate('/dashboard')}
              className="text-sm text-slate-500 hover:text-slate-700 transition-colors"
            >
              &larr; Dashboard
            </button>
            <div className="flex gap-4">
              <Link to={`/clinic/${clinicId}`} className="text-sm text-slate-500 hover:text-slate-700 transition-colors">
                Patient View
              </Link>
              <button 
                onClick={() => setShowPasswordChange(!showPasswordChange)}
                className="text-sm text-indigo-500 hover:text-indigo-700 transition-colors"
              >
                Change Password
              </button>
              <button 
                onClick={logout}
                className="text-sm text-red-500 hover:text-red-700 transition-colors"
              >
                Logout
              </button>
            </div>
          </div>
          
          {showPasswordChange && (
            <div className="bg-slate-50 p-4 rounded-xl mt-4">
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New Password"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 mb-2 text-sm"
              />
              <button
                onClick={() => {
                  if (newPassword.trim()) {
                    changePassword(newPassword);
                    setNewPassword('');
                    setShowPasswordChange(false);
                    alert('Password updated successfully');
                  }
                }}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold py-2 rounded-lg transition-colors"
              >
                Update Password
              </button>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
