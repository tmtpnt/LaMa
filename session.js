import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { db } from './db';

const key = () => new TextEncoder().encode(process.env.SESSION_SECRET);

export async function setSession(uid) {
  const t = await new SignJWT({ uid }).setProtectedHeader({ alg: 'HS256' }).setExpirationTime('30d').sign(key());
  cookies().set('lama', t, { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 30 });
}

export async function me() {
  try {
    const { payload } = await jwtVerify(cookies().get('lama')?.value || '', key());
    const { data } = await db.from('users').select('id,line_id,name,position,role').eq('id', payload.uid).single();
    return data || null;
  } catch {
    return null;
  }
}
