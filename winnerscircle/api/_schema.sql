-- Winners Circle plansysteem: schema (Postgres). Idempotent: mag elke start opnieuw draaien.
-- Tijden als timestamptz; weergave in Europe/Amsterdam gebeurt in de code.

create table if not exists members (
  id            text primary key,
  email         text not null unique,
  name          text not null default '',
  phone         text not null default '',
  role          text not null default 'member',   -- member | trainer | admin
  status        text not null default 'lead',     -- lead | trial | active | paused | cancelled
  mollie_customer_id text,
  note          text not null default '',
  created_at    timestamptz not null default now(),
  last_login_at timestamptz
);

create table if not exists login_tokens (
  token_hash  text primary key,
  email       text not null,
  code_hash   text,
  expires_at  timestamptz not null,
  used_at     timestamptz,
  created_at  timestamptz not null default now()
);

create table if not exists sessions (
  id          text primary key,
  member_id   text not null references members(id) on delete cascade,
  expires_at  timestamptz not null,
  created_at  timestamptz not null default now(),
  user_agent  text not null default ''
);

-- Producten: wat er te koop is. Prijzen beheert Sjoerd zelf.
create table if not exists plans (
  id              text primary key,
  name            text not null,
  kind            text not null,            -- subscription | credits | per_session
  credit_type     text,                     -- group | private_group | duo | personal | small_group
  price_cents     integer not null default 0,
  credits         integer not null default 0,  -- per periode (subscription) of per aankoop (credits)
  period          text,                     -- month | null
  min_months      integer not null default 0,
  valid_months    integer,                  -- geldigheid strippenkaart
  unlimited       boolean not null default false,
  description     text not null default '',
  sort            integer not null default 0,
  visible         boolean not null default true,
  created_at      timestamptz not null default now()
);

create table if not exists memberships (
  id              text primary key,
  member_id       text not null references members(id) on delete cascade,
  plan_id         text not null references plans(id),
  status          text not null default 'active',  -- active | paused | cancelled | past_due | pending
  started_at      timestamptz not null default now(),
  ends_at         timestamptz,
  next_charge_at  timestamptz,
  mollie_subscription_id text,
  mandate_id      text,
  created_at      timestamptz not null default now()
);

-- Elke mutatie van credits is een regel; saldo = som. Nooit een teller overschrijven.
create table if not exists credit_ledger (
  id          text primary key,
  member_id   text not null references members(id) on delete cascade,
  credit_type text not null,
  delta       integer not null,
  reason      text not null,                -- booking | cancel | purchase | monthly_reset | manual | expire | trial
  ref_id      text,
  expires_at  timestamptz,
  note        text not null default '',
  created_at  timestamptz not null default now()
);

create table if not exists class_types (
  id               text primary key,
  name             text not null,
  duration_min     integer not null default 45,
  capacity_default integer not null default 8,
  min_participants integer not null default 1,
  credit_type      text not null default 'group',
  guest_price_cents integer not null default 1200,
  description      text not null default '',
  color            text not null default '#ff9900',
  visibility       text not null default 'public'   -- public | group | private
);

create table if not exists groups (
  id         text primary key,
  name       text not null,
  trainer_id text references members(id),
  created_at timestamptz not null default now()
);
create table if not exists group_members (
  group_id  text not null references groups(id) on delete cascade,
  member_id text not null references members(id) on delete cascade,
  primary key (group_id, member_id)
);

create table if not exists class_templates (
  id            text primary key,
  class_type_id text not null references class_types(id),
  weekday       integer not null,           -- 1 = maandag ... 7 = zondag
  start_time    text not null,              -- 'HH:MM'
  capacity      integer not null default 8,
  trainer_id    text references members(id),
  group_id      text references groups(id),
  visibility    text not null default 'public',
  active        boolean not null default true
);

create table if not exists classes (
  id               text primary key,
  class_type_id    text not null references class_types(id),
  template_id      text references class_templates(id),
  starts_at        timestamptz not null,
  ends_at          timestamptz not null,
  capacity         integer not null default 8,
  min_participants integer not null default 1,
  trainer_id       text references members(id),
  visibility       text not null default 'public',  -- public | group | private
  group_id         text references groups(id),
  status           text not null default 'scheduled', -- scheduled | cancelled
  note             text not null default '',
  created_at       timestamptz not null default now()
);
create index if not exists classes_starts_at on classes(starts_at);

create table if not exists bookings (
  id           text primary key,
  class_id     text not null references classes(id) on delete cascade,
  member_id    text references members(id) on delete cascade,
  guest_name   text,
  guest_email  text,
  guest_phone  text,
  status       text not null default 'booked',  -- booked | waitlist | cancelled | attended | no_show | pending_payment
  paid_via     text,                            -- credit | ideal | trial | free
  payment_id   text,
  created_at   timestamptz not null default now(),
  cancelled_at timestamptz
);
create index if not exists bookings_class on bookings(class_id);
create index if not exists bookings_member on bookings(member_id);

-- Werkblokken van trainers voor privétrainingen (beschikbaarheid)
create table if not exists availability (
  id         text primary key,
  trainer_id text not null references members(id) on delete cascade,
  weekday    integer,                 -- terugkerend (1-7) ...
  date       date,                    -- ... of eenmalig
  start_time text not null,
  end_time   text not null,
  slot_min   integer not null default 45,
  active     boolean not null default true
);

-- Privétrainingen (personal, duo) op een vrij blok
create table if not exists appointments (
  id           text primary key,
  member_id    text not null references members(id) on delete cascade,
  trainer_id   text not null references members(id),
  starts_at    timestamptz not null,
  ends_at      timestamptz not null,
  kind         text not null default 'personal',  -- personal | duo
  participants integer not null default 1,
  status       text not null default 'confirmed', -- requested | confirmed | done | cancelled
  paid_via     text,
  payment_id   text,
  note         text not null default '',
  created_at   timestamptz not null default now(),
  cancelled_at timestamptz
);
create index if not exists appointments_starts on appointments(starts_at);

create table if not exists payments (
  id            text primary key,
  member_id     text references members(id) on delete set null,
  guest_email   text,
  mollie_id     text unique,
  amount_cents  integer not null,
  status        text not null default 'open',  -- open | paid | failed | expired | canceled | refunded
  description   text not null default '',
  plan_id       text,
  booking_id    text,
  appointment_id text,
  kind          text not null default 'purchase', -- purchase | subscription_first | subscription_charge | guest_booking
  created_at    timestamptz not null default now(),
  paid_at       timestamptz
);

create table if not exists site_settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists audit_log (
  id         text primary key,
  actor_id   text,
  action     text not null,
  subject    text not null default '',
  before     jsonb,
  after      jsonb,
  created_at timestamptz not null default now()
);

create table if not exists once (
  key        text primary key,
  created_at timestamptz not null default now()
);

-- Lesinformatie voor leden (10 november): voor wie, wat je meeneemt, hoeveel credits
alter table class_types add column if not exists audience text not null default '';
alter table class_types add column if not exists bring text not null default '';
alter table class_types add column if not exists credits_cost integer not null default 1;
