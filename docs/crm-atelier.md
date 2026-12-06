# JANKS atelier CRM

The Clients tab (`/admin/clients`) stores a person and their orders the way the factory forms do: one client, many orders. An order is a suit (jacket, trousers, optional vest), a shirt, or a coat/tailcoat.

Nothing on the public site reads this data. Every route checks the existing admin sign-in (`ADMIN_EMAILS` plus a Supabase session). Client photos stay in the private `client-photos` bucket. Style drawings are served only to a signed-in admin.

## Storage

No new database is required if the original client tables already exist.

Run this once, the same way as the bookings table, if you have not already:

1. Open the Supabase SQL editor for this project.
2. Paste `docs/crm-clients-table.sql`.
3. Run it.

That creates:

- `crm_clients` — name, contact, height, weight, notes
- `crm_profile_versions` — each save of a client’s order book, newest marked current
- `crm_client_photos` — files in the private `client-photos` bucket

The order book itself (styles, measurements, payments, timeline, booking links) is the JSON document in the current profile version, with `crmVersion: 2`. Older measurement profiles are kept on that version and in the history. They are not deleted.

Optional, for the morning reminder email so a retried cron does not send twice:

```sql
create table if not exists public.crm_reminder_digests (
  sent_on date primary key,
  sent_at timestamptz not null default now()
);
alter table public.crm_reminder_digests enable row level security;
```

The admin still shows reminders if this table is missing. The email is skipped entirely unless `SMTP_USER` and `SMTP_PASS` are already set. It goes to `NOTIFY_EMAIL` (or `SMTP_USER`). Clients are not emailed.

## Example data

On the Clients page, **Add example** creates James Hart, customer code `EX-1001`, email `example.james.hart@example.com`. The record is labelled EXAMPLE. It is invented. Delete it whenever you like.

## Excel

Each order can download the original blank factory workbook with the chosen cells filled in, and the hidden factory-ticket formulas left in place. Import reads a filled workbook back into an order. The three templates live in `src/data/crm/templates` and are not linked from the public site.

## Sign in

Use the account icon and sign in with an email listed in `ADMIN_EMAILS`. Then open `/admin/clients`.
