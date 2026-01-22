const fs = require('fs');

const API = 'http://localhost:5000/api';

async function req(path, opts={}){
  const res = await fetch(API+path, Object.assign({ headers: { 'Content-Type': 'application/json' }}, opts));
  const text = await res.text();
  let body = null;
  try { body = JSON.parse(text); } catch(e) { body = text; }
  return { status: res.status, body };
}

async function run(){
  console.log('Registering...');
  let r = await req('/auth/register', { method: 'POST', body: JSON.stringify({ username: 'smoke_user', email: 'smoke+test@example.com', password: 'Secret123!' }) });
  console.log('REGISTER', r.status, r.body);
  const token = r.body && r.body.accessToken;
  if (!token) { console.error('No token from register, abort'); return; }

  console.log('Verify token...');
  r = await req('/security/token/verify', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify({}) });
  console.log('VERIFY', r.status, r.body);

  console.log('Change password...');
  r = await req('/security/password/change', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify({ currentPassword: 'Secret123!', newPassword: 'NewPass!234' }) });
  console.log('CHANGE-PW', r.status, r.body);

  console.log('Login with new password...');
  r = await req('/auth/login', { method: 'POST', body: JSON.stringify({ identifier: 'smoke_user', password: 'NewPass!234' }) });
  console.log('LOGIN', r.status, r.body);
  const newToken = r.body && r.body.accessToken;
  if (!newToken) { console.error('No token after login with new password'); return; }

  console.log('Change email...');
  r = await req('/security/email/change', { method: 'POST', headers: { Authorization: `Bearer ${newToken}` }, body: JSON.stringify({ newEmail: 'smoke+test2@example.com', currentPassword: 'NewPass!234' }) });
  console.log('CHANGE-EMAIL', r.status, r.body);

  console.log('Upload ringtone...');
  const b64 = Buffer.from('hello').toString('base64');
  const dataUri = `data:audio/mpeg;base64,${b64}`;
  r = await req('/media/ringtones', { method: 'POST', body: JSON.stringify({ filename: 'smoke-ring.mp3', dataBase64: dataUri, contentType: 'audio/mpeg' }) });
  console.log('UPLOAD', r.status, r.body);
  if (r.body && r.body.url) {
    const full = 'http://localhost:5000' + r.body.url;
    console.log('Fetch uploaded file HEAD:', full);
    const h = await fetch(full, { method: 'HEAD' });
    console.log('HEAD status', h.status, 'content-length', h.headers.get('content-length'));
  }
}

run().catch(e=>{ console.error(e); process.exit(1); });
