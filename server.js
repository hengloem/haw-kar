require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');
const { google } = require('googleapis');

const app = express();
app.use(cors());
app.use(express.json());

// Serve frontend
app.use(express.static(__dirname));

// Google Sheets setup
const auth = new google.auth.GoogleAuth({
  keyFile: 'credentials.json',
  scopes: ['https://www.googleapis.com/auth/spreadsheets'],
});
const sheets = google.sheets({ version: 'v4', auth });

// Guests mapping (optional local cache)
const GUESTS = {
  1: { title: "កញ្ញា", name: "ថាន់ ជីវ៉ា" },
  2: { title: "កញ្ញា", name: "សឿន ចន្នី" },
  3: { title: "កញ្ញា", name: "ឈិត សារិត" },
  4: { title: "កញ្ញា", name: "ចិន មុត" },
  5: { title: "កញ្ញា", name: "ឌឿម ធីតា" },
  6: { title: "កញ្ញា", name: "ព្រៀម ចាន់រ៉ី" },
  7: { title: "កញ្ញា", name: "រ៉ា ប៉ន" },
  8: { title: "កញ្ញា", name: "ឈង់ រសី" },
  9: { title: "កញ្ញា", name: "អូន ស្រីដា" },
  10: { title: "លោក", name: "ថាយ ប៊ុនថី" },
  11: { title: "លោក", name: "ខន ថា" },
  12: { title: "លោក", name: "សែម សួរ" },
  13: { title: "លោកស្រី", name: "ហ៊ាន គឹមហេង" },
  14: { title: "លោកស្រី", name: "ហ៊ន់ ស្រីរុំ" }
};

// --- API ENDPOINTS ---

// Get guest info by gid
app.get('/api/guest/:gid', async (req, res) => {
  const gid = req.params.gid;
  const guest = GUESTS[gid];
  if (!guest) return res.status(404).json({ error: "Guest not found" });
  res.json({ id: gid, ...guest });
});

// Track invitation open
app.post('/api/guest/open', async (req, res) => {
  const { gid } = req.body;
  if (!GUESTS[gid]) return res.status(404).json({ error: "Guest not found" });

  const now = new Date().toISOString();
  // Update Google Sheet (column D = opened_at)
  const rowIndex = Number(gid) + 1;
  await sheets.spreadsheets.values.update({
    spreadsheetId: process.env.SHEET_ID,
    range: `Guests!D${rowIndex}`,
    valueInputOption: 'RAW',
    requestBody: { values: [[now]] }
  });

  res.json({ success: true });
});

// Push RSVP
app.post('/api/guest/rsvp', async (req, res) => {
  const { gid, rsvp, pax, note } = req.body;
  if (!GUESTS[gid]) return res.status(404).json({ error: "Guest not found" });

  const rowIndex = Number(gid) + 1;
  await sheets.spreadsheets.values.update({
    spreadsheetId: process.env.SHEET_ID,
    range: `Guests!E${rowIndex}:G${rowIndex}`,
    valueInputOption: 'RAW',
    requestBody: { values: [[rsvp, pax, note]] }
  });

  res.json({ success: true });
});

// Serve invitation page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
