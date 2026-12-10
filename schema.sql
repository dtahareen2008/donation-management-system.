
create table donors (
  id bigint generated always as identity primary key,
  name text not null,
  email text not null,
  phone text not null
);

create table campaigns (
  id bigint generated always as identity primary key,
  name text not null,
  goal numeric not null
);

create table donations (
  id bigint generated always as identity primary key,
  donor_id bigint references donors(id) on delete cascade,
  campaign_id bigint references campaigns(id) on delete cascade,
  amount numeric not null,
  donated_on date not null
);


alter table donors disable row level security;
alter table campaigns disable row level security;
alter table donations disable row level security;
