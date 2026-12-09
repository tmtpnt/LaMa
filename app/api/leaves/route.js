import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { me } from '@/lib/session';
import { push } from '@/lib/line';

const TYPES = ['ลากิจ', 'ลาป่วย', 'ลาพักร้อน', 'อื่นๆ'];

export async function POST(req) {
  const u = await me();
  if (!u) return NextResponse.json({ error: 'ยังไม่ได้เข้าสู่ระบบ' }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const ok = /^\d{4}-\d{2}-\d{2}$/;
  if (!ok.test(b.start) || !ok.test(b.end) || b.end < b.start) {
    return NextResponse.json({ error: 'วันที่ไม่ถูกต้อง' }, { status: 400 });
  }
  if ((Date.parse(b.end) - Date.parse(b.start)) / 864e5 > 60) {
    return NextResponse.json({ error: 'ขอลาได้ไม่เกิน 60 วันต่อครั้ง' }, { status: 400 });
  }
  const type = TYPES.includes(b.type) ? b.type : 'อื่นๆ';
  const { error } = await db.from('leaves').insert({
    user_id: u.id, start_date: b.start, end_date: b.end, type, reason: String(b.reason || '').slice(0, 300)
  });
  if (error) return NextResponse.json({ error: 'บันทึกไม่สำเร็จ' }, { status: 500 });

  const { data: admins } = await db.from('users').select('line_id').eq('role', 'admin');
  await Promise.all((admins || []).map(a => push(a.line_id,
    `${u.name} (${u.position || '-'}) ขอ${type} ${b.start} ถึง ${b.end}\nอนุมัติที่ ${process.env.APP_URL}`)));
  return NextResponse.json({ ok: true });
}
