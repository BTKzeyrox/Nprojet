-- Étape 2 de la séparation par entreprise (base) : clés primaires (company_id, id) + fonctions SQL qui prennent l'entreprise.
-- Chaque fonction garde un dernier paramètre p_company text default 'c1' : l'ancien serveur (qui ne le donne pas) continue de marcher pour « Entreprise 1 ».
-- Appliqué le 2026-11-30 après sauvegarde, accord de BTK : « go » (étape 2). Retour en arrière : sauvegarde df_backups (n° noté dans PLAN_IMPORTANT.md).
do $$
declare t text; pk text;
begin
  for t in
    select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and c.relname like 'df\_%'
      and c.relname not in ('df_companies', 'df_backups', 'df_restore', 'df_login_attempts', 'df_credentials')
      and exists (select 1 from pg_attribute a where a.attrelid = c.oid and a.attname = 'company_id' and not a.attisdropped)
      and exists (select 1 from pg_constraint k where k.conrelid = c.oid and k.contype = 'p' and pg_get_constraintdef(k.oid) = 'PRIMARY KEY (id)')
  loop
    select conname into pk from pg_constraint where conrelid = ('public.' || quote_ident(t))::regclass and contype = 'p';
    execute format('alter table public.%I drop constraint %I', t, pk);
    execute format('alter table public.%I add primary key (company_id, id)', t);
  end loop;
end $$;

drop function if exists public.df_next_counter(text);
create or replace function public.df_next_counter(p_key text, p_company text default 'c1') returns bigint language plpgsql as $f$
declare v bigint;
begin
  insert into public.df_counters as c (company_id, id, value) values (p_company, p_key, 1)
  on conflict (company_id, id) do update set value = c.value + 1, updated_at = now()
  returning c.value into v;
  return v;
end $f$;

drop function if exists public.df_invoice_paid(text);
create or replace function public.df_invoice_paid(p_id text, p_company text default 'c1') returns numeric language sql stable as $f$
  select coalesce(sum(case
    when c.data->>'kind' = 'in' then (c.data->>'amount_ar')::numeric
    when c.data->>'kind' = 'out' and coalesce(c.data->>'void_of', '') <> '' then -(c.data->>'amount_ar')::numeric
    else 0 end), 0)
  from public.df_cash c where c.company_id = p_company and c.data->>'invoice_id' = p_id
$f$;

drop function if exists public.df_invoice_ref_check(text, text[]);
create or replace function public.df_invoice_ref_check(p_id text, p_refs text[], p_company text default 'c1') returns jsonb language sql stable as $f$
  select jsonb_build_object(
    'taken', coalesce((select jsonb_agg(distinct r) from unnest(p_refs) r where exists (
        select 1 from public.df_invoices o,
          jsonb_array_elements(coalesce(o.data->'lines', '[]'::jsonb)) l,
          jsonb_array_elements_text(coalesce(l->'refs', '[]'::jsonb)) x
        where o.company_id = p_company and o.id <> p_id and coalesce(o.data->>'status', '') <> 'cancelled' and coalesce(o.data->>'type', 'invoice') <> 'credit_note' and x = r)), '[]'::jsonb),
    'missing', coalesce((select jsonb_agg(distinct r) from unnest(p_refs) r where not exists (
        select 1 from public.df_posts p where p.company_id = p_company and p.id = r and p.data->>'status' = 'completed')), '[]'::jsonb)
  );
$f$;

drop function if exists public.df_issue_invoice(text, timestamptz, text, integer, jsonb);
create or replace function public.df_issue_invoice(p_id text, p_expected timestamptz, p_prefix text, p_year integer, p_patch jsonb, p_company text default 'c1') returns jsonb language plpgsql as $f$
declare inv public.df_invoices%rowtype; d jsonb; n bigint; num text; refs text[]; chk jsonb;
begin
  select * into inv from public.df_invoices where company_id = p_company and id = p_id for update;
  if not found then raise exception 'invoice_missing'; end if;
  if inv.updated_at is distinct from p_expected then raise exception 'changed'; end if;
  d := inv.data;
  if coalesce(d->>'type', 'invoice') <> 'invoice' or coalesce(d->>'status', '') <> 'draft' then raise exception 'not_draft'; end if;
  d := d || coalesce(p_patch, '{}'::jsonb);
  if jsonb_typeof(d->'lines') is distinct from 'array' or jsonb_array_length(d->'lines') = 0 then raise exception 'no_lines'; end if;
  if coalesce((d->>'total_ar')::numeric, 0) <= 0 then raise exception 'no_total'; end if;
  select coalesce(array_agg(distinct x), '{}') into refs
    from jsonb_array_elements(d->'lines') l, jsonb_array_elements_text(coalesce(l->'refs', '[]'::jsonb)) x;
  chk := public.df_invoice_ref_check(p_id, refs, p_company);
  if jsonb_array_length(chk->'taken') > 0 then raise exception 'refs_taken'; end if;
  if jsonb_array_length(chk->'missing') > 0 then raise exception 'refs_missing'; end if;
  n := public.df_next_counter('invoice:' || p_year::text, p_company);
  num := public.df_format_number(p_prefix, p_year, n);
  d := d || jsonb_build_object('number', num, 'status', 'issued', 'type', 'invoice', 'issued_at', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'));
  update public.df_invoices set data = d, updated_at = now() where company_id = p_company and id = p_id;
  return d;
end $f$;

drop function if exists public.df_cancel_invoice(text, text, text, integer, text, text);
create or replace function public.df_cancel_invoice(p_id text, p_credit_id text, p_prefix text, p_year integer, p_today text, p_by text, p_company text default 'c1') returns jsonb language plpgsql as $f$
declare inv public.df_invoices%rowtype; d jsonb; n bigint; num text; cn jsonb; now_txt text;
begin
  select * into inv from public.df_invoices where company_id = p_company and id = p_id for update;
  if not found then raise exception 'invoice_missing'; end if;
  d := inv.data;
  if coalesce(d->>'type', 'invoice') <> 'invoice' or coalesce(d->>'status', '') <> 'issued' then raise exception 'not_issued'; end if;
  if public.df_invoice_paid(p_id, p_company) > 0 then raise exception 'has_payments'; end if;
  n := public.df_next_counter('credit:' || p_year::text, p_company);
  num := public.df_format_number(p_prefix, p_year, n);
  now_txt := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"');
  cn := jsonb_build_object(
    'id', p_credit_id, 'type', 'credit_note', 'number', num, 'status', 'issued', 'client_id', d->>'client_id', 'client', d->'client', 'issuer', d->'issuer',
    'issue_date', p_today, 'due_date', p_today,
    'lines', coalesce((select jsonb_agg(l - 'refs') from jsonb_array_elements(d->'lines') l), '[]'::jsonb),
    'subtotal_ar', d->'subtotal_ar', 'tax_rate', d->'tax_rate', 'tax_ar', d->'tax_ar', 'total_ar', d->'total_ar',
    'note', 'Avoir annulant la facture ' || coalesce(d->>'number', ''), 'credit_of', p_id, 'issued_at', now_txt, 'created_by', p_by, 'created_at', now_txt, 'updated_at', now_txt);
  insert into public.df_invoices (company_id, id, data, updated_at) values (p_company, p_credit_id, cn, now());
  update public.df_invoices set data = d || jsonb_build_object('status', 'cancelled', 'cancelled_by', p_credit_id), updated_at = now() where company_id = p_company and id = p_id;
  return jsonb_build_object('credit_note', cn, 'invoice_id', p_id);
end $f$;

drop function if exists public.df_pay_invoice(text, text, numeric, text, text, text, text, integer, text);
create or replace function public.df_pay_invoice(p_id text, p_cash_id text, p_amount numeric, p_date text, p_method text, p_note text, p_prefix text, p_year integer, p_by text, p_company text default 'c1') returns jsonb language plpgsql as $f$
declare inv public.df_invoices%rowtype; d jsonb; paid numeric; bal numeric; n bigint; rc text; row jsonb; now_txt text;
begin
  select * into inv from public.df_invoices where company_id = p_company and id = p_id for update;
  if not found then raise exception 'invoice_missing'; end if;
  d := inv.data;
  if coalesce(d->>'type', 'invoice') <> 'invoice' or coalesce(d->>'status', '') <> 'issued' then raise exception 'not_issued'; end if;
  if p_amount is null or p_amount <= 0 or p_amount <> trunc(p_amount) then raise exception 'bad_amount'; end if;
  paid := public.df_invoice_paid(p_id, p_company);
  bal := (d->>'total_ar')::numeric - paid;
  if p_amount > bal then raise exception 'too_much:%', greatest(bal, 0); end if;
  n := public.df_next_counter('receipt:' || p_year::text, p_company);
  rc := public.df_format_number(p_prefix, p_year, n);
  now_txt := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"');
  row := jsonb_build_object(
    'id', p_cash_id, 'kind', 'in', 'category', 'Paiement client', 'amount_ar', p_amount, 'date', p_date,
    'note', left(coalesce(p_note, ''), 300), 'client_name', coalesce(d->'client'->>'name', ''),
    'invoice_id', p_id, 'receipt_no', rc, 'payment_method', left(coalesce(p_method, ''), 40),
    'created_by', p_by, 'created_at', now_txt, 'updated_at', now_txt);
  insert into public.df_cash (company_id, id, data, updated_at) values (p_company, p_cash_id, row, now());
  return jsonb_build_object('cash', row, 'receipt_no', rc, 'paid', paid + p_amount, 'balance', bal - p_amount);
end $f$;

drop function if exists public.df_post_entries(jsonb, text);
create or replace function public.df_post_entries(p_entries jsonb, p_by text, p_company text default 'c1') returns jsonb language plpgsql as $f$
declare
  e jsonb; yr int; n bigint; num text; now_txt text; created int := 0; existing int := 0; ids jsonb := '[]'::jsonb;
begin
  now_txt := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"');
  for e in select value from jsonb_array_elements(p_entries) order by value->>'date', value->>'id' loop
    if exists (select 1 from public.df_entries where company_id = p_company and id = e->>'id') then existing := existing + 1; continue; end if;
    yr := substr(e->>'date', 1, 4)::int;
    n := public.df_next_counter('entry:' || yr::text, p_company);
    num := public.df_format_number('EC-', yr, n);
    insert into public.df_entries (company_id, id, data, updated_at)
      values (p_company, e->>'id', e || jsonb_build_object('number', num, 'created_by', p_by, 'created_at', now_txt, 'updated_at', now_txt), now());
    created := created + 1;
    ids := ids || to_jsonb(e->>'id');
  end loop;
  return jsonb_build_object('created', created, 'existing', existing, 'ids', ids);
end $f$;

drop function if exists public.df_reverse_entry(text, jsonb, text);
create or replace function public.df_reverse_entry(p_id text, p_rev jsonb, p_by text, p_company text default 'c1') returns jsonb language plpgsql as $f$
declare
  d jsonb; yr int; n bigint; num text; now_txt text; saved jsonb;
begin
  select data into d from public.df_entries where company_id = p_company and id = p_id for update;
  if d is null then raise exception 'not_found'; end if;
  if d ? 'reversal_of' then raise exception 'is_reversal'; end if;
  if d ? 'reversed_by' then raise exception 'already_reversed'; end if;
  if exists (select 1 from public.df_entries where company_id = p_company and id = p_rev->>'id') then raise exception 'already_reversed'; end if;
  now_txt := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"');
  yr := substr(p_rev->>'date', 1, 4)::int;
  n := public.df_next_counter('entry:' || yr::text, p_company);
  num := public.df_format_number('EC-', yr, n);
  saved := p_rev || jsonb_build_object('number', num, 'created_by', p_by, 'created_at', now_txt, 'updated_at', now_txt);
  insert into public.df_entries (company_id, id, data, updated_at) values (p_company, p_rev->>'id', saved, now());
  update public.df_entries set data = d || jsonb_build_object('reversed_by', p_rev->>'id', 'updated_at', now_txt), updated_at = now() where company_id = p_company and id = p_id;
  return jsonb_build_object('reversal', saved, 'id', p_id);
end $f$;

drop function if exists public.df_void_invoice_payment(text, text, text, text, text, text);
create or replace function public.df_void_invoice_payment(p_id text, p_cash_id text, p_void_id text, p_date text, p_reason text, p_by text, p_company text default 'c1') returns jsonb language plpgsql as $f$
declare inv public.df_invoices%rowtype; d jsonb; pay jsonb; row jsonb; now_txt text; reason text; paid numeric;
begin
  select * into inv from public.df_invoices where company_id = p_company and id = p_id for update;
  if not found then raise exception 'invoice_missing'; end if;
  d := inv.data;
  if coalesce(d->>'type', 'invoice') <> 'invoice' or coalesce(d->>'status', '') <> 'issued' then raise exception 'not_issued'; end if;
  reason := btrim(coalesce(p_reason, ''));
  if char_length(reason) < 10 then raise exception 'bad_reason'; end if;
  select c.data into pay from public.df_cash c where c.company_id = p_company and c.id = p_cash_id for update;
  if pay is null or pay->>'invoice_id' is distinct from p_id or pay->>'kind' is distinct from 'in' then raise exception 'payment_missing'; end if;
  if exists (select 1 from public.df_cash c where c.company_id = p_company and c.data->>'void_of' = p_cash_id) then raise exception 'already_voided'; end if;
  now_txt := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"');
  row := jsonb_build_object(
    'id', p_void_id, 'kind', 'out', 'category', 'Correction de paiement', 'amount_ar', pay->'amount_ar', 'date', p_date,
    'note', left('Annulation du paiement ' || coalesce(pay->>'receipt_no', '') || ' : ' || left(reason, 200), 300),
    'client_name', coalesce(pay->>'client_name', ''), 'invoice_id', p_id, 'void_of', p_cash_id,
    'payment_method', left(coalesce(pay->>'payment_method', ''), 40),
    'created_by', p_by, 'created_at', now_txt, 'updated_at', now_txt);
  insert into public.df_cash (company_id, id, data, updated_at) values (p_company, p_void_id, row, now());
  paid := public.df_invoice_paid(p_id, p_company);
  return jsonb_build_object('cash', row, 'void_of', p_cash_id, 'paid', paid, 'balance', (d->>'total_ar')::numeric - paid);
end $f$;

drop function if exists public.df_rename_employee(text, text);
create or replace function public.df_rename_employee(uid text, new_name text, p_company text default 'c1') returns void language sql set search_path to 'public' as $f$
  update public.df_posts
     set data = jsonb_set(data, '{employee_name}', to_jsonb(new_name)),
         updated_at = now()
   where company_id = p_company and data->>'employee_id' = uid;
$f$;
