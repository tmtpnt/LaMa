import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { db } from '@/lib/db';
import { setSession } from '@/lib/session';

export async function GET(req) {
  const q = new URL(req.url).searchParams;
  if (!q.get('code') || q.get('state') !== cookies().get('lama_state')?.value) {
    return NextResponse.redirect(process.env.APP_URL + '/?error=login');
  }
  const tok = await fetch('https://api.line.me/oauth2/v2.1/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code: q.get('code'),
      redirect_uri: process.env.APP_URL + '/api/auth/callback',
      client_id: process.env.LINE_LOGIN_CHANNEL_ID,
      client_secret: process.env.LINE_LOGIN_CHANNEL_SECRET
    })
  }).then(r => r.json());
  if (!tok.access_token) return NextResponse.redirect(process.env.APP_URL + '/?error=login');

  const p = await fetch('https://api.line.me/v2/profile', {
    headers: { Authorization: 'Bearer ' + tok.access_token }
  }).then(r => r.json());
  if (!p.userId) return NextResponse.redirect(process.env.APP_URL + '/?error=login');

  const admins = (process.env.ADMIN_LINE_IDS || '').split(',').map(s => s.trim());
  const row = { line_id: p.userId, name: p.displayName };
  if (admins.includes(p.userId)) row.role = 'admin';
  const { data, error } = await db.from('users').upsert(row, { onConflict: 'line_id' }).select('id').single();
  if (error) return NextResponse.redirect(process.env.APP_URL + '/?error=db');

  await setSession(data.id);
  return NextResponse.redirect(process.env.APP_URL + '/');
}
