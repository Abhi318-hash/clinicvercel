import express from 'express';
import http from 'http';
import { WebSocketServer } from 'ws';
import { createServer as createViteServer } from 'vite';
import fs from 'fs';
import path from 'path';

async function startServer() {
  const app = express();
  const server = http.createServer(app);

  // Persistence setup
  const DATA_FILE = path.join(process.cwd(), 'clinics.json');

  // Store clinic data: Map<clinicId, { count: number, password: string }>
  let clinicData = new Map<string, { count: number, password: string }>();

  // Load data from file
  try {
    if (fs.existsSync(DATA_FILE)) {
      const data = fs.readFileSync(DATA_FILE, 'utf8');
      const json = JSON.parse(data);
      // Migrate old format (array of [id, count]) to new format if necessary
      if (Array.isArray(json) && json.length > 0 && typeof json[0][1] === 'number') {
         clinicData = new Map(json.map(([id, count]) => [id, { count, password: 'admin' }])); // Default password for migration
      } else {
         clinicData = new Map(json);
      }
      console.log('Loaded clinics from file:', clinicData.size);
    }
  } catch (e) {
    console.error('Error loading clinics data:', e);
  }

  function saveClinics() {
    try {
      const json = JSON.stringify(Array.from(clinicData.entries()));
      fs.writeFileSync(DATA_FILE, json);
    } catch (e) {
      console.error('Error saving clinics data:', e);
    }
  }
  
  app.use(express.json());

  app.post('/api/login', (req, res) => {
    const { clinicId, password } = req.body;
    
    if (!clinicId || !password) {
      return res.status(400).json({ error: 'Missing credentials' });
    }

    const clinic = clinicData.get(clinicId);
    if (clinic && clinic.password === password) {
      return res.json({ success: true });
    }

    return res.status(401).json({ error: 'Invalid credentials' });
  });
  
  // Store client subscriptions: Map<ws, clinicId>
  const clientClinics = new Map<any, string>();
  
  // Store dashboard clients
  const dashboardClients = new Set<any>();

  // Setup WebSocket server
  const wss = new WebSocketServer({ server });

  wss.on('connection', (ws) => {
    console.log('Client connected');

    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message.toString());

        if (data.type === 'join_dashboard') {
          dashboardClients.add(ws);
          // Send initial state of all clinics (only counts, no passwords)
          const allClinics = Array.from(clinicData.entries()).map(([id, data]) => ({ id, count: data.count }));
          ws.send(JSON.stringify({ type: 'dashboard_init', clinics: allClinics }));
        }
        else if (data.type === 'create_clinic') {
          const { clinicId, password } = data;
          if (!clinicData.has(clinicId)) {
            clinicData.set(clinicId, { count: 0, password: password || 'admin' });
            saveClinics();
            broadcastDashboardUpdate(clinicId, 0);
          }
        }
        else if (data.type === 'update_clinic_password') {
          const { clinicId, password } = data;
          if (clinicData.has(clinicId)) {
            const clinic = clinicData.get(clinicId)!;
            clinicData.set(clinicId, { ...clinic, password });
            saveClinics();
          }
        }
        else if (data.type === 'delete_clinic') {
          const { clinicId } = data;
          if (clinicData.has(clinicId)) {
            clinicData.delete(clinicId);
            saveClinics();
            broadcastClinicDeleted(clinicId);
          }
        }
        else if (data.type === 'join') {
          const { clinicId } = data;
          clientClinics.set(ws, clinicId);
          
          // Initialize count if it doesn't exist (default password 'admin' if created via join - though UI prevents this now)
          if (!clinicData.has(clinicId)) {
             // Ideally we shouldn't create clinics via join anymore, but for backward compatibility/safety:
             // We won't create it here. We'll just send 0 or error.
             // But for now, let's keep the behavior but default password.
             // actually, let's NOT create it on join. Only super admin creates.
             // But to prevent breaking the patient view for non-existent clinics:
             // We can send a count of 0 but not save it.
          }
          
          const clinic = clinicData.get(clinicId);
          const count = clinic ? clinic.count : 0;
          
          // Send current count for this specific clinic
          ws.send(JSON.stringify({ 
            type: 'update', 
            count: count
          }));
        } 
        else if (data.type === 'increment' || data.type === 'decrement') {
          const clinicId = clientClinics.get(ws);
          if (!clinicId) return;

          const clinic = clinicData.get(clinicId);
          if (!clinic) return; // Can't modify non-existent clinic

          let currentCount = clinic.count;
          
          if (data.type === 'increment') {
            currentCount++;
          } else {
            currentCount = Math.max(0, currentCount - 1);
          }
          
          clinicData.set(clinicId, { ...clinic, count: currentCount });
          saveClinics();
          broadcastCount(clinicId, currentCount);
          broadcastDashboardUpdate(clinicId, currentCount);
        }
      } catch (e) {
        console.error('Error processing message:', e);
      }
    });

    ws.on('close', () => {
      clientClinics.delete(ws);
      dashboardClients.delete(ws);
      console.log('Client disconnected');
    });
  });

  function broadcastCount(clinicId: string, count: number) {
    const message = JSON.stringify({ type: 'update', count });
    wss.clients.forEach((client) => {
      if (client.readyState === client.OPEN && clientClinics.get(client) === clinicId) {
        client.send(message);
      }
    });
  }

  function broadcastDashboardUpdate(clinicId: string, count: number) {
    const message = JSON.stringify({ type: 'dashboard_update', clinicId, count });
    dashboardClients.forEach((client) => {
      if (client.readyState === client.OPEN) {
        client.send(message);
      }
    });
  }

  function broadcastClinicDeleted(clinicId: string) {
    const message = JSON.stringify({ type: 'clinic_deleted', clinicId });
    dashboardClients.forEach((client) => {
      if (client.readyState === client.OPEN) {
        client.send(message);
      }
    });
  }

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // In production, serve static files from 'dist'
    app.use(express.static('dist'));
  }

  const PORT = 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server is listening on port ${PORT}`);
  });
}

startServer();
