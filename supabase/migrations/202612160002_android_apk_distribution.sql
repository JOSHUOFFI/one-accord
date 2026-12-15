-- Extends the existing app_releases table without replacing its legacy columns.
alter table public.app_releases
  add column if not exists version_name text,
  add column if not exists version_code bigint,
  add column if not exists file_size bigint,
  add column if not exists checksum_sha256 text,
  add column if not exists release_date timestamptz,
  add column if not exists is_published boolean;

update public.app_releases set
  version_name=coalesce(version_name,version),
  release_date=coalesce(release_date,released_at,created_at),
  is_published=coalesce(is_published,status='published');
alter table public.app_releases alter column is_published set default false;
alter table public.app_releases alter column is_published set not null;
alter table public.app_releases add constraint app_release_version_code_positive check(version_code is null or version_code>0);
alter table public.app_releases add constraint app_release_file_size_valid check(file_size is null or file_size between 1 and 1073741824);
alter table public.app_releases add constraint app_release_checksum_valid check(checksum_sha256 is null or checksum_sha256 ~ '^[0-9a-f]{64}$');
alter table public.app_releases add constraint app_release_latest_published check(not is_latest or is_published);
create unique index if not exists app_release_android_latest_idx on public.app_releases(platform) where platform='android' and is_published and is_latest;
create unique index if not exists app_release_android_version_code_idx on public.app_releases(version_code) where platform='android' and version_code is not null;

drop policy if exists "public read published releases" on public.app_releases;
drop policy if exists "admin manage releases" on public.app_releases;
revoke insert,update,delete on public.app_releases from anon,authenticated;
create policy "public read published releases" on public.app_releases for select to anon,authenticated using(is_published);
create policy "admin read all releases" on public.app_releases for select to authenticated using(public.is_admin());

create table if not exists public.app_release_downloads(
 id bigint generated always as identity primary key,
 release_id uuid references public.app_releases(id) on delete set null,
 platform text not null check(platform in ('android','ios')),
 initiated_at timestamptz not null default now(),
 initiation_status text not null check(initiation_status in ('initiated','failed','unavailable'))
);
alter table public.app_release_downloads enable row level security;
revoke all on public.app_release_downloads from anon,authenticated;

create or replace function public.create_android_release_draft(p_version_name text,p_version_code bigint,p_release_notes text,p_file_path text,p_file_size bigint,p_checksum_sha256 text)
returns public.app_releases language plpgsql security definer set search_path='' as $$
declare r public.app_releases;
begin
 if not public.is_admin() then raise exception 'Administrator access required'; end if;
 if p_version_name !~ '^[0-9]+\.[0-9]+\.[0-9]+([+-][a-zA-Z0-9.-]+)?$' or p_version_code<=0 then raise exception 'Invalid version metadata'; end if;
 if p_release_notes is null or length(p_release_notes)>10000 then raise exception 'Release notes are too long'; end if;
 if p_file_size not between 1 and 1073741824 or p_checksum_sha256 !~ '^[0-9a-f]{64}$' then raise exception 'Invalid APK details'; end if;
 if p_file_path !~ ('^android/'||p_version_code::text||'/[0-9a-f-]{36}\.apk$') then raise exception 'Invalid release file path'; end if;
 insert into public.app_releases(platform,version,version_name,version_code,release_name,release_notes,file_path,file_size,checksum_sha256,status,is_published,is_latest,release_date)
 values('android',p_version_name,p_version_name,p_version_code,'Android '||p_version_name,p_release_notes,p_file_path,p_file_size,p_checksum_sha256,'draft',false,false,now()) returning * into r;
 return r;
end $$;

create or replace function public.publish_android_release(p_release_id uuid,p_make_latest boolean default false)
returns public.app_releases language plpgsql security definer set search_path='' as $$
declare r public.app_releases;
begin
 if not public.is_admin() then raise exception 'Administrator access required'; end if;
 perform pg_advisory_xact_lock(hashtext('android-release-publish'));
 select * into r from public.app_releases where id=p_release_id and platform='android' for update;
 if not found or r.file_path is null or r.version_code is null or r.checksum_sha256 is null then raise exception 'Release is incomplete'; end if;
 if p_make_latest then update public.app_releases set is_latest=false where platform='android' and is_published and is_latest and id<>p_release_id; end if;
 update public.app_releases set status='published',is_published=true,is_latest=p_make_latest,released_at=now(),release_date=coalesce(release_date,now()) where id=p_release_id returning * into r;
 return r;
end $$;

create or replace function public.unpublish_android_release(p_release_id uuid)
returns public.app_releases language plpgsql security definer set search_path='' as $$
declare r public.app_releases;
begin
 if not public.is_admin() then raise exception 'Administrator access required'; end if;
 update public.app_releases set status='unpublished',is_published=false,is_latest=false where id=p_release_id and platform='android' returning * into r;
 if not found then raise exception 'Android release not found'; end if; return r;
end $$;

create or replace function public.delete_android_release(p_release_id uuid)
returns text language plpgsql security definer set search_path='' as $$
declare p text;
begin
 if not public.is_admin() then raise exception 'Administrator access required'; end if;
 delete from public.app_releases where id=p_release_id and platform='android' and not is_published and not is_latest returning file_path into p;
 if p is null then raise exception 'Only unpublished Android releases can be deleted'; end if; return p;
end $$;
revoke all on function public.create_android_release_draft(text,bigint,text,text,bigint,text) from public,anon;
revoke all on function public.publish_android_release(uuid,boolean) from public,anon;
revoke all on function public.unpublish_android_release(uuid) from public,anon;
revoke all on function public.delete_android_release(uuid) from public,anon;
grant execute on function public.create_android_release_draft(text,bigint,text,text,bigint,text),public.publish_android_release(uuid,boolean),public.unpublish_android_release(uuid),public.delete_android_release(uuid) to authenticated;

-- Keep the bucket private: published files are served with short-lived signed URLs.
update storage.buckets set public=false,file_size_limit=1073741824,allowed_mime_types=array['application/vnd.android.package-archive','application/octet-stream'] where id='app-releases';
drop policy if exists "admins update app releases" on storage.objects;
drop policy if exists "admins delete app releases" on storage.objects;
drop policy if exists "admins upload app releases" on storage.objects;
create policy "admins upload unique app releases" on storage.objects for insert to authenticated with check(bucket_id='app-releases' and public.is_admin() and name ~ '^android/[1-9][0-9]*/[0-9a-f-]{36}\.apk$');
