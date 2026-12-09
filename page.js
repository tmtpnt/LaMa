'use client';
import { useCallback, useEffect, useState } from 'react';

const pad = n => String(n).padStart(2, '0');
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' });
const ST = { pending: 'รออนุมัติ', approved: 'อนุมัติแล้ว', rejected: 'ไม่อนุมัติ', cancelled: 'ยกเลิก' };

function eachDay(a, b, fn) {
  for (let t = Date.parse(a); t <= Date.parse(b); t += 864e5) fn(new Date(t).toISOString().slice(0, 10));
}

export default function Home() {
  const [month, setMonth] = useState(today().slice(0, 7));
  const [s, setS] = useState(null);
  const [sel, setSel] = useState(today());
  const [msg, setMsg] = useState('');
  const [pos, setPos] = useState('');
  const [f, setF] = useState({ start: today(), end: today(), type: 'ลากิจ', reason: '' });

  const load = useCallback(async () => {
    const r = await fetch('/api/state?month=' + month);
    setS(r.status === 401 ? { anon: true } : await r.json());
  }, [month]);
  useEffect(() => { load(); }, [load]);

  async function send(url, method, body) {
    setMsg('กำลังบันทึก…');
    const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    setMsg(r.ok ? '' : j.error || 'ไม่สำเร็จ');
    await load();
    return r.ok;
  }

  if (!s) return <p>กำลังโหลด…</p>;
  if (s.anon) return (
    <>
      <h1>LaMa</h1>
      <p>ระบบแจ้งวันลาของทีม</p>
      <a href="/api/auth/login"><button className="main">เข้าสู่ระบบด้วย LINE</button></a>
    </>
  );

  const me = s.me;
  const [y, mo] = month.split('-').map(Number);
  const nDays = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  const lead = new Date(Date.UTC(y, mo - 1, 1)).getUTCDay();
  const first = month + '-01', last = month + '-' + pad(nDays);
  const byDay = {};
  s.cal.forEach(l => eachDay(l.start_date < first ? first : l.start_date, l.end_date > last ? last : l.end_date,
    d => (byDay[d] ||= []).push(l.users)));
  const dayList = byDay[sel] || [];
  const groups = {};
  dayList.forEach(u => (groups[u.position || 'ไม่ระบุตำแหน่ง'] ||= []).push(u.name));
  const shift = n => { const d = new Date(Date.UTC(y, mo - 1 + n, 1)); setMonth(d.toISOString().slice(0, 7)); setSel(d.toISOString().slice(0, 10)); };

  if (!me.position) return (
    <>
      <h1>สวัสดี {me.name}</h1>
      <p>ตำแหน่งของคุณคืออะไร?</p>
      <div className="row">
        <input value={pos} onChange={e => setPos(e.target.value)} placeholder="เช่น ช่างภาพ" maxLength={60} />
        <button className="main" onClick={() => send('/api/me', 'POST', { position: pos })}>บันทึก</button>
      </div>
      <p className="err">{msg}</p>
    </>
  );

  return (
    <>
      <div className="bar">
        <h1>LaMa</h1>
        <button onClick={async () => { await fetch('/api/auth/logout', { method: 'POST' }); load(); }}>ออกจากระบบ</button>
      </div>
      <p className="mute">{me.name} · {me.position} · {me.role === 'admin' ? 'ผู้ดูแล' : 'สมาชิก'}</p>
      <p className="err" role="status">{msg}</p>

      {me.role === 'admin' && s.pending.length > 0 && (
        <div className="card">
          <strong>รออนุมัติ ({s.pending.length})</strong>
          {s.pending.map(l => (
            <div key={l.id} style={{ borderTop: '1px solid #dde7e3', marginTop: 8, paddingTop: 8 }}>
              {l.users.name} ({l.users.position || '-'}) · {l.type}<br />
              {l.start_date} ถึง {l.end_date}{l.reason ? ' · ' + l.reason : ''}
              <div className="row">
                <button className="main" onClick={() => send('/api/leaves/' + l.id, 'PATCH', { action: 'approve' })}>อนุมัติ</button>
                <button onClick={() => send('/api/leaves/' + l.id, 'PATCH', { action: 'reject' })}>ไม่อนุมัติ</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="card">
        <div className="bar">
          <button onClick={() => shift(-1)} aria-label="เดือนก่อน">‹</button>
          <strong>{new Date(Date.UTC(y, mo - 1, 1)).toLocaleDateString('th-TH', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</strong>
          <button onClick={() => shift(1)} aria-label="เดือนถัดไป">›</button>
        </div>
        <div className="grid">
          {['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'].map(d => <div key={d}>{d}</div>)}
          {Array.from({ length: lead }, (_, i) => <span key={'x' + i} />)}
          {Array.from({ length: nDays }, (_, i) => {
            const d = month + '-' + pad(i + 1), n = (byDay[d] || []).length;
            return (
              <button key={d} className={(n ? 'has ' : '') + (d === sel ? 'sel' : '')} onClick={() => setSel(d)}>
                {i + 1}<br />{n ? 'ลา ' + n : '\u00a0'}
              </button>
            );
          })}
        </div>
        <p><strong>{sel} ลา {dayList.length} คน</strong></p>
        {Object.entries(groups).map(([k, v]) => <div key={k}>{k} {v.length} คน: {v.join(', ')}</div>)}
      </div>

      <div className="card">
        <strong>ขอลา</strong>
        <div className="row">
          <label>เริ่ม<input type="date" value={f.start} onChange={e => setF({ ...f, start: e.target.value, end: e.target.value > f.end ? e.target.value : f.end })} /></label>
          <label>ถึง<input type="date" value={f.end} min={f.start} onChange={e => setF({ ...f, end: e.target.value })} /></label>
        </div>
        <div className="row">
          <select value={f.type} onChange={e => setF({ ...f, type: e.target.value })}>
            {['ลากิจ', 'ลาป่วย', 'ลาพักร้อน', 'อื่นๆ'].map(t => <option key={t}>{t}</option>)}
          </select>
          <input placeholder="เหตุผล (ไม่บังคับ)" value={f.reason} maxLength={300} onChange={e => setF({ ...f, reason: e.target.value })} />
        </div>
        <button className="main" onClick={async () => { if (await send('/api/leaves', 'POST', f)) setF({ ...f, reason: '' }); }}>ส่งใบลา</button>
      </div>

      <div className="card">
        <strong>ใบลาของฉัน</strong>
        {s.mine.length === 0 && <p className="mute">ยังไม่มี</p>}
        {s.mine.map(l => (
          <div key={l.id} className="bar" style={{ borderTop: '1px solid #dde7e3', marginTop: 8, paddingTop: 8 }}>
            <span>{l.start_date} ถึง {l.end_date} · {l.type}<br /><span className="mute">{ST[l.status]}</span></span>
            {['pending', 'approved'].includes(l.status) && (
              <button onClick={() => send('/api/leaves/' + l.id, 'PATCH', { action: 'cancel' })}>ยกเลิก</button>
            )}
          </div>
        ))}
      </div>
      <p className="mute">รหัส LINE ของคุณ (ใช้ตั้งผู้ดูแล): {me.line_id}</p>
    </>
  );
}
