import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { push } from '@/lib/line';
export const dynamic = 'force-dynamic';

export async function GET(req) {
  if (req.headers.get('authorization') !== 'Bearer ' + process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' });
  const { data } = await db.from('leaves').select('users(name,position)').eq('status', 'approved')
    .lte('start_date', today).gte('end_date', today);
  if (!data || !data.length) return NextResponse.json({ sent: 0 });

  const by = {};
  data.forEach(l => (by[l.users.position || 'ไม่ระบุตำแหน่ง'] ||= []).push(l.users.name));
  const text = 'วันนี้ลา ' + data.length + ' คน\n' +
    Object.entries(by).map(([k, v]) => `${k} ${v.length} คน: ${v.join(', ')}`).join('\n');

  let q = db.from('users').select('line_id');
  if (process.env.NOTIFY_ALL !== '1') q = q.eq('role', 'admin');
  const { data: to } = await q;
  await Promise.all((to || []).map(t => push(t.line_id, text)));
  return NextResponse.json({ sent: (to || []).length });
}
