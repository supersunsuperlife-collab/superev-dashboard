-- ============================================
-- 明日车库 Supabase 数据库初始化脚本
-- 在 Supabase Dashboard > SQL Editor 中执行
-- ============================================

-- 1. 用户档案表
create table profiles (
  id uuid references auth.users on delete cascade primary key,
  display_name text not null,
  role text not null default 'viewer' check (role in ('admin', 'viewer')),
  created_at timestamptz default now()
);

-- 新用户注册时自动创建 profile
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into profiles (id, display_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'role', 'viewer')
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure handle_new_user();

-- 2. 上传记录表
create table uploads (
  id uuid default gen_random_uuid() primary key,
  uploaded_by uuid references profiles(id),
  filename text not null,
  uploaded_at timestamptz default now(),
  is_current boolean default false
);

-- 3. 解析数据表
create table parsed_data (
  id uuid default gen_random_uuid() primary key,
  upload_id uuid references uploads(id) on delete cascade,
  data_json jsonb not null,
  created_at timestamptz default now()
);

-- 4. 开启 RLS
alter table profiles enable row level security;
alter table uploads enable row level security;
alter table parsed_data enable row level security;

-- 5. RLS 策略

-- profiles: 登录用户可查看所有 profile
create policy "Authenticated users can view profiles"
  on profiles for select
  to authenticated
  using (true);

-- profiles: 用户可更新自己的 profile
create policy "Users can update own profile"
  on profiles for update
  to authenticated
  using (auth.uid() = id);

-- uploads: 登录用户可查看
create policy "Authenticated users can view uploads"
  on uploads for select
  to authenticated
  using (true);

-- uploads: admin 可插入
create policy "Admins can insert uploads"
  on uploads for insert
  to authenticated
  with check (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

-- uploads: admin 可更新 is_current
create policy "Admins can update uploads"
  on uploads for update
  to authenticated
  using (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

-- parsed_data: 登录用户可查看
create policy "Authenticated users can view parsed_data"
  on parsed_data for select
  to authenticated
  using (true);

-- parsed_data: admin 可插入
create policy "Admins can insert parsed_data"
  on parsed_data for insert
  to authenticated
  with check (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

-- 6. 索引
create index idx_uploads_is_current on uploads(is_current) where is_current = true;
create index idx_parsed_data_upload_id on parsed_data(upload_id);
