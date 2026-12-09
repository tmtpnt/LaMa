import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { me } from '@/lib/session';
import { push } from '@/lib/line';

export async function PATCH(req, { params }) {
  const u = await me();
  if (!u) return NextResponse.json({ error: 'ยังไม่ได้เข้าสู่ระบบ' }, { status: 401 });
  const { action } = await req.json().catch(() => ({}));
  const { data: l } = await db.from('leaves').select('*, users(line_id)').eq('id', params.id).single();
  if (!l) return NextResponse.json({ error: 'ไม่พบใบลา' }, { status: 404 });

  if (action === 'cancel') {
    if (l.user_id !== u.id || !['pending', 'approved'].includes(l.status)) {
      return NextResponse.json({ error: 'ยกเลิกไม่ได้' }, { status: 403 });
    }
    await db.from('leaves').update({ status: 'cancelled' }).eq('id', l.id);
    return NextResponse.json({ ok: true });
  }
  if (!['approve', 'reject'].includes(action) || u.role !== 'admin' || l.status !== 'pending') {
    return NextResponse.json({ error: 'ไม่มีสิทธิ์' }, { status: 403 });
  }
  const status = action === 'approve' ? 'approved' : 'rejected';
  await db.from('leaves').update({ status, decided_by: u.id }).eq('id', l.id);
  await push(l.users.line_id,
    `ใบลา ${l.start_date} ถึง ${l.end_date} ${status === 'approved' ? 'อนุมัติแล้ว' : 'ไม่อนุมัติ'}`);
  return NextResponse.json({ ok: true });
}
