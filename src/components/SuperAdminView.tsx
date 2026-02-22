import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface ClinicData {
  id: string;
  count: number;
}

export default function SuperAdminView() {
  const { logout, changePassword, changeSuperAdminPassword } = useAuth();
  const [clinics, setClinics] = useState<ClinicData[]>([]);
  const [newClinicId, setNewClinicId] = useState('');
  const [newClinicPassword, setNewClinicPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordType, setPasswordType] = useState<'admin' | 'super'>('admin');
  const ws = useRef<WebSocket | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}`;

    ws.current = new WebSocket(wsUrl);

    ws.current.onopen = () => {
      console.log('Connected to super admin dashboard');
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
      } else if (data.type === 'clinic_deleted') {
        setClinics(prev => prev.filter(c => c.id !== data.clinicId));
      }
    };

    return () => ws.current?.close();
  }, []);

  const handleCreateClinic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClinicId.trim() || !newClinicPassword.trim()) return;
    
    ws.current?.send(JSON.stringify({ 
      type: 'create_clinic', 
      clinicId: newClinicId.trim(),
      password: newClinicPassword.trim()
    }));
    setNewClinicId('');
    setNewClinicPassword('');
  };

  const handleDeleteClinic = (clinicId: string) => {
    if (confirm(`Are you sure you want to delete clinic "${clinicId}"?`)) {
      ws.current?.send(JSON.stringify({ 
        type: 'delete_clinic', 
        clinicId 
      }));
    }
  };

  const [selectedClinicId, setSelectedClinicId] = useState('');

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword.trim()) return;
    
    if (passwordType === 'admin') {
      if (!selectedClinicId) {
        alert('Please select a clinic');
        return;
      }
      ws.current?.send(JSON.stringify({
        type: 'update_clinic_password',
        clinicId: selectedClinicId,
        password: newPassword.trim()
      }));
      alert(`Password for clinic "${selectedClinicId}" updated successfully`);
    } else {
      changeSuperAdminPassword(newPassword);
      alert('Super Admin password changed successfully');
    }
    setNewPassword('');
  };

  return (
    <main className="bg-slate-50 font-sans min-h-screen p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-slate-800">Super Admin Dashboard</h1>
          <div className="flex gap-4">
            <Link to="/" className="text-indigo-600 hover:text-indigo-800 font-medium px-4 py-2">
              Home
            </Link>
            <button 
              onClick={() => { logout(); navigate('/'); }}
              className="bg-red-500 hover:bg-red-600 text-white font-bold py-2 px-4 rounded-lg transition-colors"
            >
              Logout
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Management */}
          <div className="space-y-8">
            {/* Add Clinic */}
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h2 className="text-xl font-semibold text-slate-800 mb-4">Add New Clinic</h2>
              <form onSubmit={handleCreateClinic} className="space-y-3">
                <input
                  type="text"
                  value={newClinicId}
                  onChange={(e) => setNewClinicId(e.target.value)}
                  placeholder="Clinic ID"
                  className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <input
                  type="text"
                  value={newClinicPassword}
                  onChange={(e) => setNewClinicPassword(e.target.value)}
                  placeholder="Clinic Password"
                  className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="submit"
                  disabled={!newClinicId.trim() || !newClinicPassword.trim()}
                  className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-2 px-4 rounded-lg transition-colors disabled:opacity-50"
                >
                  Add Clinic
                </button>
              </form>
            </div>

            {/* Change Password */}
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h2 className="text-xl font-semibold text-slate-800 mb-4">Change Password</h2>
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div className="flex gap-4 mb-2">
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="radio"
                      checked={passwordType === 'super'}
                      onChange={() => setPasswordType('super')}
                      className="mr-2 text-indigo-600 focus:ring-indigo-500"
                    />
                    Super Admin
                  </label>
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="radio"
                      checked={passwordType === 'admin'}
                      onChange={() => setPasswordType('admin')}
                      className="mr-2 text-indigo-600 focus:ring-indigo-500"
                    />
                    Clinic Admin
                  </label>
                </div>

                {passwordType === 'admin' && (
                  <select
                    value={selectedClinicId}
                    onChange={(e) => setSelectedClinicId(e.target.value)}
                    className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                  >
                    <option value="">Select Clinic</option>
                    {clinics.map((clinic) => (
                      <option key={clinic.id} value={clinic.id}>
                        {clinic.id}
                      </option>
                    ))}
                  </select>
                )}

                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder={passwordType === 'super' ? "New Super Admin Password" : "New Clinic Password"}
                  className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="submit"
                  disabled={!newPassword.trim() || (passwordType === 'admin' && !selectedClinicId)}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded-lg transition-colors disabled:opacity-50"
                >
                  Update Password
                </button>
              </form>
            </div>
          </div>

          {/* Right Column: Clinic List */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h2 className="text-xl font-semibold text-slate-800 mb-4">Active Clinics ({clinics.length})</h2>
              {clinics.length === 0 ? (
                <p className="text-slate-500 text-center py-8">No active clinics found.</p>
              ) : (
                <div className="space-y-4">
                  {clinics.map((clinic) => (
                    <div key={clinic.id} className="flex justify-between items-center p-4 bg-slate-50 rounded-xl border border-slate-100">
                      <div>
                        <h3 className="font-semibold text-slate-800">{clinic.id}</h3>
                        <p className="text-sm text-slate-500">Patients: {clinic.count}</p>
                      </div>
                      <div className="flex gap-2">
                        <Link 
                          to={`/admin/${encodeURIComponent(clinic.id)}`}
                          className="px-3 py-1 bg-indigo-100 text-indigo-700 rounded-lg text-sm font-medium hover:bg-indigo-200 transition-colors"
                        >
                          Manage
                        </Link>
                        <button
                          onClick={() => handleDeleteClinic(clinic.id)}
                          className="px-3 py-1 bg-red-100 text-red-700 rounded-lg text-sm font-medium hover:bg-red-200 transition-colors"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
