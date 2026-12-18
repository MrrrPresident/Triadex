import express from 'express';
import servicesRouter from './routes/services.js';

const app = express();

app.use(express.json());

app.use('/api/services', servicesRouter);

app.use((req, res) => {
  res.status(404).json({ erreur: 'Ressource introuvable' });
});

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ erreur: 'JSON invalide' });
  }
  console.error(err);
  res.status(500).json({ erreur: 'Erreur du serveur' });
});

export default app;