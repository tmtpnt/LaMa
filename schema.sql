create table users (
  id uuid primary key default gen_random_uuid(),
  line_id text unique not null,
  name text not null,
  position text,
  role text not null default 'member',
  created_at timestamptz default now()
);
create table leaves (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  start_date date not null,
  end_date date not null,
  type text not null default 'ลากิจ',
  reason text,
  status text not null default 'pending' check (status in ('pending','approved','rejected','cancelled')),
  decided_by uuid references users(id),
  created_at timestamptz default now(),
  check (end_date >= start_date)
);
alter table users enable row level security;
alter table leaves enable row level security;
