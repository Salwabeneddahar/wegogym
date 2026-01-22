// Media controller: handles base64 uploads for ringtones (client settings) and vault assets (admin), writing to /uploads.
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

// Accepts JSON payload { filename, dataBase64, contentType }
exports.uploadRingtone = async (req, res, next) => {
  try {
    const { filename, dataBase64, contentType } = req.body || {};
    if (!filename || !dataBase64) return res.status(400).json({ message: 'Missing file data' });

    const uploadsRoot = path.join(__dirname, '..', 'uploads', 'ringtones');
    if (!fs.existsSync(uploadsRoot)) fs.mkdirSync(uploadsRoot, { recursive: true });

    // Normalize filename
    const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
    const outPath = path.join(uploadsRoot, safeName);

    // Data URI or pure base64
    let base64 = dataBase64;
    const comma = dataBase64.indexOf(',');
    if (comma !== -1) base64 = dataBase64.slice(comma + 1);

    const buffer = Buffer.from(base64, 'base64');
    fs.writeFileSync(outPath, buffer);

    const publicUrl = `/uploads/ringtones/${encodeURIComponent(safeName)}`;
    res.status(201).json({ url: publicUrl, filename: safeName, contentType: contentType || 'audio/mpeg' });
  } catch (err) {
    next(err);
  }
};

// Accepts JSON payload { filename, dataBase64, contentType }
exports.uploadVaultMedia = async (req, res, next) => {
  try {
    const { filename, dataBase64, contentType } = req.body || {};
    if (!filename || !dataBase64) return res.status(400).json({ message: 'Missing file data' });

    const uploadsRoot = path.join(__dirname, '..', 'uploads', 'vault');
    if (!fs.existsSync(uploadsRoot)) fs.mkdirSync(uploadsRoot, { recursive: true });

    const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_') || `asset-${uuidv4()}`;
    const outPath = path.join(uploadsRoot, safeName);

    let base64 = dataBase64;
    const comma = dataBase64.indexOf(',');
    if (comma !== -1) base64 = dataBase64.slice(comma + 1);

    const buffer = Buffer.from(base64, 'base64');
    fs.writeFileSync(outPath, buffer);

    const publicUrl = `/uploads/vault/${encodeURIComponent(safeName)}`;
    const inferredType = contentType && contentType.includes('video') ? 'VIDEO' : contentType && contentType.includes('gif') ? 'GIF' : 'IMAGE';
    res.status(201).json({ url: publicUrl, type: inferredType, filename: safeName });
  } catch (err) {
    next(err);
  }
};

// Simple health endpoint for media subsystem
exports.mediaHealth = async (req, res) => {
  res.json({ ok: true, uploads: true });
};
