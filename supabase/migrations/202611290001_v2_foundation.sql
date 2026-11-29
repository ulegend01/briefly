-- Briefly V2 foundation. Apply only to a dedicated development database.
begin;
create table public.profiles (
 id uuid primary key references auth.users(id) on delete restrict,
 display_name text not null check (char_length(display_name) between 1 and 100),
 created_at timestamptz not null default now()
);
create table public.publications (
 id uuid primary key default gen_random_uuid(),
 author_id uuid not null references public.profiles(id),
 title text not null check (char_length(title) between 1 and 160),
 preview text not null default '' check (char_length(preview)<=2000),
 status text not null default 'draft' check (status in ('draft','published','archived')),
 created_at timestamptz not null default now()
);
create table public.content_versions (
 id uuid primary key default gen_random_uuid(),
 publication_id uuid not null references public.publications(id),
 version integer not null check (version>0),
 object_path text not null unique,
 wrapped_key bytea not null,
 created_at timestamptz not null default now(),
 unique(publication_id,version), unique(publication_id,id)
);
create table public.orders (
 id uuid primary key default gen_random_uuid(),
 buyer_id uuid not null references public.profiles(id),
 publication_id uuid not null references public.publications(id),
 content_version_id uuid not null,
 amount_units numeric(39,0) not null check(amount_units>0),
 asset text not null check(asset='CKB_TESTNET'),
 request_id uuid not null,
 status text not null default 'pending' check(status in ('pending','paid','expired','failed')),
 created_at timestamptz not null default now(),
 foreign key(publication_id,content_version_id) references public.content_versions(publication_id,id),
 unique(buyer_id,request_id), unique(id,buyer_id,publication_id,content_version_id)
);
create table public.payments (
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null unique references public.orders(id),
 payment_hash text not null unique check(payment_hash ~ '^0x[0-9a-f]{64}$'),
 invoice text not null,
 status text not null default 'pending' check(status in ('pending','settled','expired','failed')),
 settled_at timestamptz,
 check ((status='settled')=(settled_at is not null))
);
create table public.entitlements (
 buyer_id uuid not null,
 publication_id uuid not null,
 content_version_id uuid not null,
 order_id uuid not null unique,
 granted_at timestamptz not null default now(),
 primary key(buyer_id,content_version_id),
 foreign key(order_id,buyer_id,publication_id,content_version_id) references public.orders(id,buyer_id,publication_id,content_version_id)
);
create index publications_author_idx on public.publications(author_id);
create index orders_buyer_idx on public.orders(buyer_id);
create index orders_publication_idx on public.orders(publication_id);
alter table public.profiles enable row level security;
alter table public.publications enable row level security;
alter table public.content_versions enable row level security;
alter table public.orders enable row level security;
alter table public.payments enable row level security;
alter table public.entitlements enable row level security;
revoke all on public.profiles,public.publications,public.content_versions,public.orders,public.payments,public.entitlements from anon,authenticated;
grant select on public.publications to anon,authenticated;
grant select on public.profiles,public.orders,public.entitlements to authenticated;
create policy profiles_self_read on public.profiles for select to authenticated using (id=(select auth.uid()));
create policy publications_public_read on public.publications for select to anon,authenticated using(status='published' or author_id=(select auth.uid()));
create policy orders_self_read on public.orders for select to authenticated using(buyer_id=(select auth.uid()));
create policy entitlements_self_read on public.entitlements for select to authenticated using(buyer_id=(select auth.uid()));
-- All writes and sensitive key/payment reads are server-only until audited APIs exist.
commit;
