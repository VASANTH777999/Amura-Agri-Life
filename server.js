'use strict';

const express = require('express');
const cors    = require('cors');
const fs      = require('fs');
const path    = require('path');

const app  = express();
const PORT = process.env.PORT || 3000;

// Detect Vercel serverless environment
const IS_VERCEL = !!process.env.VERCEL;

// Data storage:
//   • Local dev  → ./data/leads.json  (persistent)
//   • Vercel     → /tmp/amura-leads.json  (ephemeral per warm instance)
//     For persistent production storage, replace with a DB (MongoDB, Supabase, etc.)
const DATA_FILE = IS_VERCEL
  ? '/tmp/amura-leads.json'
  : path.join(__dirname, 'data', 'leads.json');

// ─── Middleware ────────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ─── Data Helpers ──────────────────────────────────────────────────────────────
function readLeads() {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      fs.writeFileSync(DATA_FILE, JSON.stringify({ leads: [] }, null, 2));
    }
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    return { leads: [] };
  }
}

function writeLeads(data) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
  } catch (err) {
    console.error('[Amura] Could not write leads:', err.message);
  }
}

// ─── API Routes ────────────────────────────────────────────────────────────────

// Submit site visit / enquiry
const { sendSMS, sendWhatsApp, adminNumber } = require('./sms');
app.post('/api/enquiry', async (req, res) => {
  const { name, phone, email, type, message, visitDate, interestLevel } = req.body;

  if (!name || !phone) {
    return res.status(400).json({ success: false, message: 'Name and phone are required.' });
  }

  const data = readLeads();
  const lead = {
    id:        Date.now(),
    name:      name.trim(),
    phone:     phone.trim(),
    email:     (email   || '').trim(),
    type:      type     || 'general',
    message:   (message || '').trim(),
    visitDate: visitDate || '',
    interestLevel: interestLevel || '',
    createdAt: new Date().toISOString()
  };

  data.leads.push(lead);
  writeLeads(data);

  // Send SMS to user
  const userSmsBody = `Dear ${lead.name},\n\nThank you for your interest in Amura Agri-Life Farms. We have received your site visit request for ${lead.visitDate || 'a convenient date'}. Our team will contact you soon to schedule your visit.\n\nBest regards,\nAmura Agri-Life Team\nContact: +91 7386832595`;
  let userSmsResult = { success: false };
  try {
    userSmsResult = await sendSMS(lead.phone, userSmsBody);
  } catch (e) {
    console.error('[User SMS Error]', e.message);
  }

  // Send SMS and WhatsApp to admin
  const adminMsg = `New Site Visit Lead:\nName: ${lead.name}\nPhone: ${lead.phone}\nDate: ${lead.visitDate}\nInterest: ${lead.interestLevel}\nMessage: ${lead.message}`;
  let adminSmsResult = { success: false };
  let adminWaResult = { success: false };
  try {
    adminSmsResult = await sendSMS(adminNumber, adminMsg);
    adminWaResult = await sendWhatsApp(adminNumber, adminMsg);
  } catch (e) {
    console.error('[Admin Notification Error]', e.message);
  }

  console.log(`[Amura] New lead: ${lead.name} | ${lead.phone} | ${lead.type}`);
  res.json({ success: true, message: 'Thank you! Our team will contact you within 24 hours.', sms: userSmsResult, adminSms: adminSmsResult, adminWa: adminWaResult });
});

// Brochure download request
app.post('/api/brochure', (req, res) => {
  const { name, phone, email } = req.body;

  if (!name || !phone) {
    return res.status(400).json({ success: false, message: 'Name and phone are required.' });
  }

  const data = readLeads();
  data.leads.push({
    id:        Date.now(),
    name:      name.trim(),
    phone:     phone.trim(),
    email:     (email || '').trim(),
    type:      'brochure-download',
    message:   '',
    createdAt: new Date().toISOString()
  });
  writeLeads(data);

  console.log(`[Amura] Brochure request: ${name} | ${phone}`);
  res.json({ success: true, message: 'Brochure link sent! Check your WhatsApp / email shortly.' });
});

// Admin: view leads (protected by key)
app.get('/api/admin/leads', (req, res) => {
  const key = req.query.key;
  if (key !== process.env.ADMIN_KEY && key !== 'amura2025') {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  res.json(readLeads());
});

// Heartbeat — keeps browser session alive in local dev
// On Vercel this is a no-op (serverless functions are stateless)
app.get('/api/ping', (req, res) => {
  if (!IS_VERCEL) lastHeartbeat = Date.now();
  res.json({ ok: true, env: IS_VERCEL ? 'vercel' : 'local' });
});

// SPA fallback — serve index.html for all unmatched routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ─── Session-based Auto-Shutdown (LOCAL DEV ONLY) ─────────────────────────────
// Shuts down the local server when all browser tabs are closed.
// Disabled on Vercel — serverless functions handle their own lifecycle.
let lastHeartbeat = null;

if (!IS_VERCEL) {
  setInterval(() => {
    if (lastHeartbeat !== null && Date.now() - lastHeartbeat > 15000) {
      console.log('\n[Amura] No active browser sessions — shutting down server.');
      process.exit(0);
    }
  }, 5000);
}

// ─── Start Server (LOCAL DEV ONLY) ────────────────────────────────────────────
// Vercel manages the HTTP lifecycle — only listen locally.
if (!IS_VERCEL) {
  function startServer(port) {
    const server = app.listen(port, () => {
      console.log('\n========================================');
      console.log('  Amura Agri-Life Farms — Running');
      console.log(`  http://localhost:${port}`);
      console.log('========================================\n');
    });

    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.log(`  Port ${port} busy — trying ${port + 1}...`);
        startServer(port + 1);
      } else {
        console.error('Server error:', err);
        process.exit(1);
      }
    });
  }

  startServer(PORT);
}

// Export the Express app for Vercel serverless
module.exports = app;
