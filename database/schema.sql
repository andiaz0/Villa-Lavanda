create extension if not exists pgcrypto;
create extension if not exists btree_gist;

create table if not exists bookings (
  id uuid primary key default gen_random_uuid(),
  booking_reference text unique not null,
  first_name text not null,
  last_name text not null,
  guest_email text not null,
  guest_phone text not null,
  guest_language text not null default 'en' check (guest_language in ('en', 'sq', 'mk')),
  guest_notes text,
  booking_type text not null default 'OVERNIGHT',
  check_in date not null,
  check_out date not null,
  total_guests integer not null check (total_guests between 1 and 6),
  total_cents integer not null,
  currency text not null default 'EUR',
  status text not null default 'PENDING' check (status in ('PENDING', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'COMPLETED')),
  checkin_reminder_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (check_out > check_in)
);

alter table bookings drop constraint if exists bookings_total_guests_check;
alter table bookings add constraint bookings_total_guests_check check (total_guests between 1 and 6);

alter table bookings drop constraint if exists bookings_no_confirmed_overlap;
alter table bookings add constraint bookings_no_confirmed_overlap exclude using gist (
  daterange(check_in, check_out, '[)') with &&
) where (status in ('CONFIRMED', 'COMPLETED'));

create table if not exists contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  message text not null,
  language text not null default 'en' check (language in ('en', 'sq', 'mk')),
  created_at timestamptz not null default now()
);

create or replace function create_booking_request(
  p_first_name text, p_last_name text, p_guest_email text, p_guest_phone text,
  p_check_in date, p_check_out date, p_total_guests integer, p_guest_language text,
  p_guest_notes text, p_booking_type text
) returns bookings language plpgsql security definer as $$
declare
  nights integer := p_check_out - p_check_in;
  nightly_price integer := case when p_total_guests <= 2 then 15000 else 20000 end;
  reference text := 'VL-' || to_char(now(), 'YYYY') || '-' || upper(substr(encode(gen_random_bytes(5), 'hex'), 1, 8));
  created bookings;
begin
  if p_check_out <= p_check_in then raise exception 'Check-out must be after check-in'; end if;
  if p_total_guests not between 1 and 6 then raise exception 'Guest capacity exceeded'; end if;
  if exists (select 1 from bookings b where b.status in ('CONFIRMED', 'COMPLETED') and daterange(b.check_in, b.check_out, '[)') && daterange(p_check_in, p_check_out, '[)')) then
    raise exception 'Selected dates are unavailable';
  end if;
  insert into bookings (booking_reference, first_name, last_name, guest_email, guest_phone, guest_language, guest_notes, booking_type, check_in, check_out, total_guests, total_cents)
  values (reference, p_first_name, p_last_name, p_guest_email, p_guest_phone, p_guest_language, p_guest_notes, p_booking_type, p_check_in, p_check_out, p_total_guests, nights * nightly_price)
  returning * into created;
  return created;
end;
$$;

revoke all on function create_booking_request(text, text, text, text, date, date, integer, text, text, text) from public, anon, authenticated;
grant execute on function create_booking_request(text, text, text, text, date, date, integer, text, text, text) to service_role;
