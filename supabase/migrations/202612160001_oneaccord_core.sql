-- OneAccord production schema. Run in the Supabase SQL editor or with Supabase CLI.
create extension if not exists pgcrypto;

create type public.enquiry_status as enum ('new','open','in_progress','awaiting_response','resolved','closed');
create type public.priority_level as enum ('low','normal','high','urgent');
create type public.feedback_kind as enum ('general_feedback','suggestion','feature_request','bug_report','technical_complaint','user_experience','other_complaint','review');
create type public.review_status as enum ('pending','approved','rejected','unpublished');
create type public.content_status as enum ('draft','scheduled','published','unpublished');

create table public.admin_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null default 'admin' check (role in ('owner','admin','editor','support')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id)
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admin_profiles p where p.user_id = (select auth.uid()) and p.active = true)
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

create table public.contact_enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) <= 254 and email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  category text not null check (category in ('General enquiry','Technical support','Partnership','Organiser support','Business enquiry','Media and press','Other')),
  subject text not null check (char_length(subject) between 1 and 160),
  message text not null check (char_length(message) between 1 and 5000),
  status public.enquiry_status not null default 'new',
  priority public.priority_level not null default 'normal',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index contact_enquiries_created_idx on public.contact_enquiries(created_at desc);
create index contact_enquiries_status_idx on public.contact_enquiries(status);

create table public.enquiry_replies (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null references public.contact_enquiries(id) on delete cascade,
  admin_id uuid not null references public.admin_profiles(user_id),
  body text not null check (char_length(body) between 1 and 10000),
  delivery_status text not null default 'queued' check (delivery_status in ('queued','sent','failed','not_configured')),
  delivery_error text,
  created_at timestamptz not null default now()
);
create table public.enquiry_internal_notes (
  id uuid primary key default gen_random_uuid(), enquiry_id uuid not null references public.contact_enquiries(id) on delete cascade,
  admin_id uuid not null references public.admin_profiles(user_id), body text not null check (char_length(body) between 1 and 5000), created_at timestamptz not null default now()
);

create table public.feedback_submissions (
  id uuid primary key default gen_random_uuid(),
  name text check (name is null or char_length(name) <= 120),
  email text check (email is null or (char_length(email) <= 254 and email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')),
  kind public.feedback_kind not null,
  subject text not null check (char_length(subject) between 1 and 160),
  message text not null check (char_length(message) between 1 and 5000),
  attachment_path text,
  status text not null default 'new' check (status in ('new','open','in_progress','resolved','archived')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index feedback_created_idx on public.feedback_submissions(created_at desc);
create index feedback_kind_idx on public.feedback_submissions(kind);
create table public.feedback_replies (
  id uuid primary key default gen_random_uuid(), submission_id uuid not null references public.feedback_submissions(id) on delete cascade,
  admin_id uuid not null references public.admin_profiles(user_id), body text not null check (char_length(body) between 1 and 10000),
  delivery_status text not null default 'queued' check (delivery_status in ('queued','sent','failed','not_configured')),
  delivery_error text, created_at timestamptz not null default now()
);
create table public.feedback_internal_notes (
  id uuid primary key default gen_random_uuid(), submission_id uuid not null references public.feedback_submissions(id) on delete cascade,
  admin_id uuid not null references public.admin_profiles(user_id), body text not null check (char_length(body) between 1 and 5000), created_at timestamptz not null default now()
);
create table public.testimonials (
  id uuid primary key default gen_random_uuid(), feedback_id uuid references public.feedback_submissions(id) on delete set null,
  display_name text not null check (char_length(display_name) between 1 and 100), quote text not null check (char_length(quote) between 10 and 1200),
  publication_consent boolean not null default false, status public.review_status not null default 'pending', featured boolean not null default false, reviewer_note text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), published_at timestamptz
);

create table public.app_releases (
  id uuid primary key default gen_random_uuid(), platform text not null check (platform in ('android','ios')),
  version text not null check (version ~ '^[0-9]+\.[0-9]+\.[0-9]+([+-][a-zA-Z0-9.-]+)?$'), release_name text not null check (char_length(release_name) <= 120),
  release_notes text not null default '' check (char_length(release_notes) <= 10000), file_path text, store_url text,
  status public.content_status not null default 'draft', is_latest boolean not null default false, released_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check ((platform = 'android' and (file_path is not null or store_url is not null)) or (platform = 'ios' and store_url is not null))
);
create unique index app_release_latest_platform_idx on public.app_releases(platform) where is_latest and status='published';
create table public.announcements (
  id uuid primary key default gen_random_uuid(), slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 1 and 180), summary text not null check (char_length(summary) between 1 and 350),
  body text not null check (char_length(body) between 1 and 30000), image_path text,
  category text not null check (category in ('App Update','New Feature','Maintenance','Important Notice','General Announcement','Community News')),
  status public.content_status not null default 'draft', author_id uuid references public.admin_profiles(user_id),
  publish_at timestamptz, expires_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check (status <> 'scheduled' or publish_at is not null), check (expires_at is null or publish_at is null or expires_at>publish_at)
);
create index announcements_public_idx on public.announcements(status,publish_at,expires_at);
create table public.advertisements (
  id uuid primary key default gen_random_uuid(), title text not null check (char_length(title) between 1 and 180), advertiser text not null check (char_length(advertiser) <= 180),
  image_path text not null, destination_url text not null check (destination_url ~ '^https://'), placement text not null check (placement in ('homepage_promo','homepage_banner','content_inline','footer_promo','sponsored_content')),
  campaign_description text, priority integer not null default 0, status public.content_status not null default 'draft', starts_at timestamptz, ends_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), check (status <> 'scheduled' or starts_at is not null), check (ends_at is null or starts_at is null or ends_at > starts_at)
);
create index advertisements_active_idx on public.advertisements(status,placement,starts_at,ends_at,priority desc);
create table public.advertisement_metrics (
  id uuid primary key default gen_random_uuid(), advertisement_id uuid not null references public.advertisements(id) on delete cascade,
  metric text not null check (metric in ('impression','click')), dedupe_key text not null, created_at timestamptz not null default now(), unique(advertisement_id,metric,dedupe_key)
);
create index ad_metrics_created_idx on public.advertisement_metrics(created_at desc);
create table public.admin_activity_logs (
  id uuid primary key default gen_random_uuid(), admin_id uuid references public.admin_profiles(user_id), action text not null,
  target_table text, target_id uuid, metadata jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
create index activity_created_idx on public.admin_activity_logs(created_at desc);

-- updated_at and protected admin audit trail
create or replace function public.set_updated_at() returns trigger language plpgsql set search_path='' as $$ begin new.updated_at=now(); return new; end $$;
do $$ declare t text; begin foreach t in array array['contact_enquiries','feedback_submissions','testimonials','app_releases','announcements','advertisements'] loop execute format('create trigger %I_updated before update on public.%I for each row execute function public.set_updated_at()',t,t); end loop; end $$;
create or replace function public.audit_admin_change() returns trigger language plpgsql security definer set search_path='' as $$
begin insert into public.admin_activity_logs(admin_id,action,target_table,target_id,metadata) values(auth.uid(),lower(tg_op),tg_table_name,coalesce(new.id,old.id),jsonb_build_object('at',now())); return coalesce(new,old); end $$;
do $$ declare t text; begin foreach t in array array['contact_enquiries','enquiry_replies','enquiry_internal_notes','feedback_submissions','feedback_replies','feedback_internal_notes','testimonials','app_releases','announcements','advertisements'] loop execute format('create trigger %I_audit after insert or update or delete on public.%I for each row when (public.is_admin()) execute function public.audit_admin_change()',t,t); end loop; end $$;

alter table public.admin_profiles enable row level security;
alter table public.contact_enquiries enable row level security;
alter table public.enquiry_replies enable row level security;
alter table public.enquiry_internal_notes enable row level security;
alter table public.feedback_submissions enable row level security;
alter table public.feedback_replies enable row level security;
alter table public.feedback_internal_notes enable row level security;
alter table public.testimonials enable row level security;
alter table public.app_releases enable row level security;
alter table public.announcements enable row level security;
alter table public.advertisements enable row level security;
alter table public.advertisement_metrics enable row level security;
alter table public.admin_activity_logs enable row level security;

grant select on public.admin_profiles to authenticated;
grant insert on public.contact_enquiries to anon,authenticated;
grant select,update on public.contact_enquiries to authenticated;
grant insert on public.enquiry_replies,public.enquiry_internal_notes to authenticated;
grant select on public.enquiry_replies,public.enquiry_internal_notes to authenticated;
grant insert on public.feedback_submissions to anon,authenticated;
grant select,update on public.feedback_submissions to authenticated;
grant insert,select on public.feedback_replies,public.feedback_internal_notes to authenticated;
grant insert,select on public.testimonials to anon,authenticated;
grant update,delete on public.testimonials to authenticated;
grant select on public.app_releases,public.announcements,public.advertisements to anon,authenticated;
grant insert,update,delete on public.app_releases,public.announcements,public.advertisements to authenticated;
grant select on public.advertisement_metrics,public.admin_activity_logs to authenticated;

create policy "admin profiles readable by admins" on public.admin_profiles for select to authenticated using (public.is_admin());
create policy "public submit enquiries" on public.contact_enquiries for insert to anon,authenticated with check (status='new' and priority='normal');
create policy "admin manage enquiries" on public.contact_enquiries for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin manage replies" on public.enquiry_replies for all to authenticated using (public.is_admin()) with check (public.is_admin() and admin_id=auth.uid());
create policy "admin manage notes" on public.enquiry_internal_notes for all to authenticated using (public.is_admin()) with check (public.is_admin() and admin_id=auth.uid());
create policy "public submit feedback" on public.feedback_submissions for insert to anon,authenticated with check (status='new');
create policy "admin manage feedback" on public.feedback_submissions for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin manage feedback replies" on public.feedback_replies for all to authenticated using (public.is_admin()) with check (public.is_admin() and admin_id=auth.uid());
create policy "admin manage feedback notes" on public.feedback_internal_notes for all to authenticated using (public.is_admin()) with check (public.is_admin() and admin_id=auth.uid());
create policy "public read approved testimonials" on public.testimonials for select to anon,authenticated using (status='approved' and publication_consent=true);
create policy "public submit review" on public.testimonials for insert to anon,authenticated with check (status='pending' and featured=false and reviewer_note is null and publication_consent=true);
create policy "admin manage testimonials" on public.testimonials for all to authenticated using (public.is_admin()) with check (public.is_admin());
create or replace function public.submit_testimonial(p_display_name text,p_email text,p_quote text,p_consent boolean)
returns uuid language plpgsql security definer set search_path='' as $$
declare feedback_id uuid; review_id uuid; display text;
begin
 if p_consent is distinct from true then raise exception 'publication consent is required'; end if;
 if p_quote is null or char_length(trim(p_quote))<10 or char_length(p_quote)>1200 then raise exception 'review must be 10 to 1200 characters'; end if;
 if p_display_name is not null and char_length(p_display_name)>100 then raise exception 'display name is too long'; end if;
 if p_email is not null and (char_length(p_email)>254 or p_email !~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$') then raise exception 'email is invalid'; end if;
 display=coalesce(nullif(trim(p_display_name),''),'Anonymous');
 insert into public.feedback_submissions(name,email,kind,subject,message) values(nullif(trim(p_display_name),''),nullif(trim(p_email),''),'review','Testimonial submission',trim(p_quote)) returning id into feedback_id;
 insert into public.testimonials(feedback_id,display_name,quote,publication_consent,status) values(feedback_id,display,trim(p_quote),true,'pending') returning id into review_id;
 return review_id;
end $$;
revoke all on function public.submit_testimonial(text,text,text,boolean) from public;
grant execute on function public.submit_testimonial(text,text,text,boolean) to anon,authenticated;
create policy "public read published releases" on public.app_releases for select to anon,authenticated using (status='published');
create policy "admin manage releases" on public.app_releases for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "public read live announcements" on public.announcements for select to anon,authenticated using (status in ('published','scheduled') and (publish_at is null or publish_at<=now()) and (expires_at is null or expires_at>now()));
create policy "admin manage announcements" on public.announcements for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "public read active ads" on public.advertisements for select to anon,authenticated using (status in ('published','scheduled') and (starts_at is null or starts_at<=now()) and (ends_at is null or ends_at>now()));
create policy "admin manage ads" on public.advertisements for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin read ad metrics" on public.advertisement_metrics for select to authenticated using (public.is_admin());
create policy "admin read audit logs" on public.admin_activity_logs for select to authenticated using (public.is_admin());

-- Private insert-only RPC for ad telemetry; metrics cannot be read or changed by visitors.
create or replace function public.record_ad_metric(p_ad_id uuid,p_metric text,p_key text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if p_metric not in ('impression','click') or length(p_key)<12 or length(p_key)>128 then raise exception 'invalid metric'; end if;
 if not exists(select 1 from public.advertisements a where a.id=p_ad_id and a.status in ('published','scheduled') and (a.starts_at is null or a.starts_at<=now()) and (a.ends_at is null or a.ends_at>now())) then return; end if;
 insert into public.advertisement_metrics(advertisement_id,metric,dedupe_key) values(p_ad_id,p_metric,p_key) on conflict do nothing;
end $$;
revoke all on function public.record_ad_metric(uuid,text,text) from public;
grant execute on function public.record_ad_metric(uuid,text,text) to anon,authenticated;

create or replace function public.admin_dashboard_summary()
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if not public.is_admin() then raise exception 'administrator access required' using errcode='42501'; end if;
 select jsonb_build_object(
  'total_enquiries',(select count(*) from public.contact_enquiries),
  'unread_enquiries',(select count(*) from public.contact_enquiries where status='new'),
  'open_support',(select count(*) from public.contact_enquiries where status not in ('resolved','closed')),
  'resolved_enquiries',(select count(*) from public.contact_enquiries where status='resolved'),
  'total_feedback',(select count(*) from public.feedback_submissions),
  'pending_reviews',(select count(*) from public.testimonials where status='pending'),
  'published_announcements',(select count(*) from public.announcements where status in ('published','scheduled') and (publish_at is null or publish_at<=now()) and (expires_at is null or expires_at>now())),
  'active_advertisements',(select count(*) from public.advertisements where status in ('published','scheduled') and (starts_at is null or starts_at<=now()) and (ends_at is null or ends_at>now())),
  'total_releases',(select count(*) from public.app_releases),
  'latest_version',(select version from public.app_releases where is_latest and status='published' order by released_at desc nulls last limit 1),
  'recent_enquiries',(select coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) from (select id,name,subject,status,created_at from public.contact_enquiries order by created_at desc limit 5) q),
  'recent_activity',(select coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) from (select action,target_table,created_at from public.admin_activity_logs order by created_at desc limit 6) q)
 ) into result;
 return result;
end $$;
revoke all on function public.admin_dashboard_summary() from public;
grant execute on function public.admin_dashboard_summary() to authenticated;

-- Storage buckets. APK files remain private; signed downloads are issued only for published releases.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('app-releases','app-releases',false,2147483648,array['application/vnd.android.package-archive','application/octet-stream']),
 ('public-media','public-media',true,10485760,array['image/jpeg','image/png','image/webp']),
 ('feedback-private','feedback-private',false,8388608,array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict(id) do update set public=excluded.public,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
create policy "admins read app releases" on storage.objects for select to authenticated using (bucket_id='app-releases' and public.is_admin());
create policy "admins upload app releases" on storage.objects for insert to authenticated with check (bucket_id='app-releases' and public.is_admin());
create policy "admins update app releases" on storage.objects for update to authenticated using (bucket_id='app-releases' and public.is_admin()) with check (bucket_id='app-releases' and public.is_admin());
create policy "admins delete app releases" on storage.objects for delete to authenticated using (bucket_id='app-releases' and public.is_admin());
create policy "public read public media" on storage.objects for select to anon,authenticated using (bucket_id='public-media');
create policy "admins insert public media" on storage.objects for insert to authenticated with check (bucket_id='public-media' and public.is_admin());
create policy "admins update public media" on storage.objects for update to authenticated using (bucket_id='public-media' and public.is_admin()) with check (bucket_id='public-media' and public.is_admin());
create policy "admins delete public media" on storage.objects for delete to authenticated using (bucket_id='public-media' and public.is_admin());
create policy "admin access private feedback files" on storage.objects for select to authenticated using (bucket_id='feedback-private' and public.is_admin());
create policy "public add private feedback files" on storage.objects for insert to anon,authenticated with check (bucket_id='feedback-private' and name ~ '^[0-9a-f-]{36}/[a-zA-Z0-9_.-]{1,100}$');
