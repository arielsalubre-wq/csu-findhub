'use strict';

/**
 * CSU FindHUB - Web-Based Lost and Found Management System
 * Entry point: boots the HTTP server.
 *
 * Architecture (see docs/LW8, LW9): three-tier layered design
 *   Presentation  -> public/ (web UI)
 *   Application   -> src/services/ (business rules, one service per concern)
 *   Data          -> src/repositories/ + SQLite database + uploads/
 */

const path = require('node:path');
const { createApp } = require('./src/app');

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';

const root = __dirname;

const { server, db } = createApp({
  dbPath: process.env.DB_PATH || path.join(root, 'data', 'findhub.db'),
  uploadsDir: process.env.UPLOADS_DIR || path.join(root, 'uploads'),
  publicDir: path.join(root, 'public'),
});

server.listen(PORT, HOST, () => {
  console.log('');
  console.log('  CSU FindHUB - Lost and Found Management System');
  console.log('  -------------------------------------------------');
  console.log(`  Running at: http://localhost:${PORT}`);
  console.log('');
  console.log('  Demo accounts (password shown after the slash):');
  console.log('    student@csu.edu.ph    / Student123!');
  console.log('    personnel@csu.edu.ph  / Personnel123!');
  console.log('    admin@csu.edu.ph      / Admin123!');
  console.log('');
});

function shutdown() {
  console.log('\nShutting down CSU FindHUB...');
  server.close(() => {
    try { db.close(); } catch { /* already closed */ }
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
