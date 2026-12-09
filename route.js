import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { me } from '@/lib/session';
export const dynamic = 'force-dynamic';

export async function GET(req) {
  const u = await me();
  if (!u) return NextResponse.json({ error: 'login' }, { status: 401 });
  const m = new URL(req.url).searchParams.get('month') || '';
  if (!/^\d{4}-\d{2}$/.test(m)) return NextResponse.json({ error: 'month' }, { status: 400 });
  const [y, mo] = m.split('-').map(Number);
  const first = m + '-01';
  const last = m + '-' + String(new Date(Date.UTC(y, mo, 0)).getUTCDate()).padStart(2, '0');

  const [mine, cal, pending] = await Promise.all([
    db.from('leaves').select('*').eq('user_id', u.id).order('created_at', { ascending: false }).limit(30),
    db.from('leaves').select('start_date,end_date,users(name,position)').eq('status', 'approved')
      .lte('start_date', last).gte('end_date', first),
    u.role === 'admin'
      ? db.from('leaves').select('*, users(name,position)').eq('status', 'pending').order('created_at')
      : Promise.resolve({ data: [] })
  ]);
  return NextResponse.json({ me: u, mine: mine.data || [], cal: cal.data || [], pending: pending.data || [] });
}
