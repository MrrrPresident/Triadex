import express from 'express';
import servicesRouter from './routes/services.js';
import authRouter from './routes/auth.js';
import billetsRouter from './routes/billets.js';
import sallesRouter from './routes/salles.js';
import ressourcesRouter from './routes/ressources.js';
import fluxRouter from './routes/flux.js';
import patientsRouter from './routes/patients.js';

const app = express();

app.use(express.json());

app.use('/api/services', servicesRouter);
app.use('/api/auth', authRouter);
app.use('/api/billets', billetsRouter);
app.use('/api/salles', sallesRouter);
app.use('/api/ressources', ressourcesRouter);
app.use('/api/flux', fluxRouter);
app.use('/api/patients', patientsRouter);

app.use((req, res) => {
  res.status(404).json({ erreur: 'Ressource introuvable.' });
});

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ erreur: 'JSON invalide.' });
  }
  console.error(err);
  res.status(500).json({ erreur: 'Erreur du serveur.' });
});

export default app;