import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';

import { connectDatabase } from './config/db.js';
import { ensureSeedData } from './services/seedData.js';
import contactsRouter from './routes/contacts.js';
import templatesRouter from './routes/templates.js';
import draftsRouter from './routes/drafts.js';
import settingsRouter from './routes/settings.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.use('/api', settingsRouter);
app.use('/api/contacts', contactsRouter);
app.use('/api/templates', templatesRouter);
app.use('/api/drafts', draftsRouter);

const clientDistPath = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

app.use((err, req, res, _next) => {
  console.error('[API Error]', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
  });
});

async function start() {
  await connectDatabase();
  await ensureSeedData();
  const server = app.listen(PORT, () => {
    console.log(`[Server] CRM Email Draft API listening on http://localhost:${PORT}`);
  });
  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(
        `[Startup Failed] Port ${PORT} is already in use by another process.`
      );
    } else {
      console.error('[Server Error]', err);
    }
    process.exit(1);
  });
}

start().catch((err) => {
  console.error('[Startup Failed]', err);
  process.exit(1);
});
