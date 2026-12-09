import { NextResponse } from 'next/server';
import crypto from 'crypto';

export async function GET() {
  const state = crypto.randomBytes(16).toString('hex');
  const u = new URL('https://access.line.me/oauth2/v2.1/authorize');
  u.search = new URLSearchParams({
    response_type: 'code',
    client_id: process.env.LINE_LOGIN_CHANNEL_ID,
    redirect_uri: process.env.APP_URL + '/api/auth/callback',
    state,
    scope: 'profile',
    bot_prompt: 'aggressive'
  }).toString();
  const res = NextResponse.redirect(u);
  res.cookies.set('lama_state', state, { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 600 });
  return res;
}
