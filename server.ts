import 'dotenv/config';
import express from 'express';
import path from 'path';
import authRoutes from './server/routes/authRoutes';
import playerRoutes from './server/routes/playerRoutes';
import gameRoutes from './server/routes/gameRoutes';
import tableRoutes from './server/routes/tableRoutes';
import leaderboardRoutes from './server/routes/leaderboardRoutes';
import adminRoutes from './server/routes/adminRoutes';

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'fest-casino-night' });
  });

  // REST API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/players', playerRoutes);
  app.use('/api/games', gameRoutes);
  app.use('/api/tables', tableRoutes);
  app.use('/api/leaderboard', leaderboardRoutes);
  app.use('/api/admin', adminRoutes);

  // Explicit 404 for unmatched /api routes
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Vite dev middleware or production static build
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FEST CASINO NIGHT server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
