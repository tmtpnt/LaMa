import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { me } from '@/lib/session';

export async function POST(req) {
  const u = await me();
  if (!u) return NextResponse.json({ error: 'ยังไม่ได้เข้าสู่ระบบ' }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const position = String(b.position || '').trim().slice(0, 60);
  if (!position) return NextResponse.json({ error: 'กรอกตำแหน่ง' }, { status: 400 });
  await db.from('users').update({ position }).eq('id', u.id);
  return NextResponse.json({ ok: true });
}
