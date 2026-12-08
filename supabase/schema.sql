-- =====================================================================
-- ESCALA GERENCIAL 5x2 — Estrutura Supabase
-- Execute no SQL Editor do Supabase. Pode ser executado mais de uma vez.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. ADMINISTRADORES (quem pode alterar dados)
-- ---------------------------------------------------------------------
create table if not exists public.administradores (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.administradores enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.administradores where user_id = auth.uid()
  );
$$;

drop policy if exists "admin_le_propio_registro" on public.administradores;
create policy "admin_le_propio_registro"
  on public.administradores for select
  to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------------------
-- 2. FUNÇÃO GENÉRICA DE updated_at
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- 3. GESTORES
-- ---------------------------------------------------------------------
create table if not exists public.gestores (
  id               uuid primary key default gen_random_uuid(),
  nome             text not null check (char_length(trim(nome)) > 0),
  cargo            text not null check (char_length(trim(cargo)) > 0),
  horario_entrada  time,
  horario_saida    time,
  ativo            boolean not null default true,
  ordem            integer not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists idx_gestores_ativo on public.gestores(ativo);

create or replace trigger trg_gestores_updated_at
  before update on public.gestores
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- 4. ESCALAS
-- ---------------------------------------------------------------------
create table if not exists public.escalas (
  id           uuid primary key default gen_random_uuid(),
  nome         text not null check (char_length(trim(nome)) > 0),
  data_inicio  date not null,
  data_fim     date not null,
  status       text not null default 'rascunho'
               check (status in ('rascunho', 'publicada', 'arquivada')),
  created_by   uuid references auth.users(id) on delete set null default auth.uid(),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint escalas_periodo_valido check (data_fim >= data_inicio)
);

create index if not exists idx_escalas_data_inicio on public.escalas(data_inicio desc);
create index if not exists idx_escalas_status      on public.escalas(status);

create or replace trigger trg_escalas_updated_at
  before update on public.escalas
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- 5. SEMANAS DA ESCALA (3 por escala)
-- ---------------------------------------------------------------------
create table if not exists public.escala_semanas (
  id             uuid primary key default gen_random_uuid(),
  escala_id      uuid not null references public.escalas(id) on delete cascade,
  numero_semana  smallint not null check (numero_semana between 1 and 3),
  data_inicio    date not null,
  data_fim       date not null,
  created_at     timestamptz not null default now(),
  constraint escala_semanas_unica unique (escala_id, numero_semana),
  constraint escala_semanas_periodo check (data_fim >= data_inicio)
);

create index if not exists idx_escala_semanas_escala on public.escala_semanas(escala_id);

-- ---------------------------------------------------------------------
-- 6. MARCAÇÕES T/F
-- ---------------------------------------------------------------------
create table if not exists public.escala_marcacoes (
  id          uuid primary key default gen_random_uuid(),
  semana_id   uuid not null references public.escala_semanas(id) on delete cascade,
  gestor_id   uuid not null references public.gestores(id) on delete cascade,
  data        date not null,
  tipo        char(1) not null check (tipo in ('T', 'F')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint escala_marcacoes_unica unique (semana_id, gestor_id, data)
);

create index if not exists idx_marcacoes_semana on public.escala_marcacoes(semana_id);
create index if not exists idx_marcacoes_gestor on public.escala_marcacoes(gestor_id);

create or replace trigger trg_marcacoes_updated_at
  before update on public.escala_marcacoes
  for each row execute function public.set_updated_at();

-- Ao alterar uma marcação, atualiza o updated_at da escala (histórico)
create or replace function public.touch_escala_from_marcacao()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_semana uuid := coalesce(new.semana_id, old.semana_id);
begin
  update public.escalas e
     set updated_at = now()
    from public.escala_semanas s
   where s.id = v_semana
     and e.id = s.escala_id;
  return null;
end;
$$;

create or replace trigger trg_marcacoes_touch_escala
  after insert or update or delete on public.escala_marcacoes
  for each row execute function public.touch_escala_from_marcacao();

-- ---------------------------------------------------------------------
-- 7. VIEWS AUXILIARES (respeitam RLS via security_invoker)
-- ---------------------------------------------------------------------
create or replace view public.vw_cobertura_diaria
with (security_invoker = true) as
select
  s.escala_id,
  s.id            as semana_id,
  s.numero_semana,
  m.data,
  extract(isodow from m.data)::int as dia_semana,   -- 1=Seg ... 7=Dom
  count(*) filter (where m.tipo = 'T') as gestores_trabalhando,
  count(*) filter (where m.tipo = 'F') as gestores_folga
from public.escala_marcacoes m
join public.escala_semanas  s on s.id = m.semana_id
group by s.escala_id, s.id, s.numero_semana, m.data;

create or replace view public.vw_validacao_5x2
with (security_invoker = true) as
select
  s.escala_id,
  s.id            as semana_id,
  s.numero_semana,
  m.gestor_id,
  count(*) filter (where m.tipo = 'T') as dias_trabalho,
  count(*) filter (where m.tipo = 'F') as dias_folga,
  (count(*) filter (where m.tipo = 'T') = 5
   and count(*) filter (where m.tipo = 'F') = 2) as valido
from public.escala_marcacoes m
join public.escala_semanas  s on s.id = m.semana_id
group by s.escala_id, s.id, s.numero_semana, m.gestor_id;

-- ---------------------------------------------------------------------
-- 8. RLS — leitura para autenticados, escrita só para administradores
-- ---------------------------------------------------------------------
alter table public.gestores         enable row level security;
alter table public.escalas          enable row level security;
alter table public.escala_semanas   enable row level security;
alter table public.escala_marcacoes enable row level security;

-- GESTORES
drop policy if exists "gestores_select" on public.gestores;
drop policy if exists "gestores_insert" on public.gestores;
drop policy if exists "gestores_update" on public.gestores;
drop policy if exists "gestores_delete" on public.gestores;
create policy "gestores_select" on public.gestores
  for select to authenticated using (true);
create policy "gestores_insert" on public.gestores
  for insert to authenticated with check (public.is_admin());
create policy "gestores_update" on public.gestores
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "gestores_delete" on public.gestores
  for delete to authenticated using (public.is_admin());

-- ESCALAS
drop policy if exists "escalas_select" on public.escalas;
drop policy if exists "escalas_insert" on public.escalas;
drop policy if exists "escalas_update" on public.escalas;
drop policy if exists "escalas_delete" on public.escalas;
create policy "escalas_select" on public.escalas
  for select to authenticated using (true);
create policy "escalas_insert" on public.escalas
  for insert to authenticated with check (public.is_admin());
create policy "escalas_update" on public.escalas
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "escalas_delete" on public.escalas
  for delete to authenticated using (public.is_admin());

-- SEMANAS
drop policy if exists "semanas_select" on public.escala_semanas;
drop policy if exists "semanas_insert" on public.escala_semanas;
drop policy if exists "semanas_update" on public.escala_semanas;
drop policy if exists "semanas_delete" on public.escala_semanas;
create policy "semanas_select" on public.escala_semanas
  for select to authenticated using (true);
create policy "semanas_insert" on public.escala_semanas
  for insert to authenticated with check (public.is_admin());
create policy "semanas_update" on public.escala_semanas
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "semanas_delete" on public.escala_semanas
  for delete to authenticated using (public.is_admin());

-- MARCAÇÕES
drop policy if exists "marcacoes_select" on public.escala_marcacoes;
drop policy if exists "marcacoes_insert" on public.escala_marcacoes;
drop policy if exists "marcacoes_update" on public.escala_marcacoes;
drop policy if exists "marcacoes_delete" on public.escala_marcacoes;
create policy "marcacoes_select" on public.escala_marcacoes
  for select to authenticated using (true);
create policy "marcacoes_insert" on public.escala_marcacoes
  for insert to authenticated with check (public.is_admin());
create policy "marcacoes_update" on public.escala_marcacoes
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "marcacoes_delete" on public.escala_marcacoes
  for delete to authenticated using (public.is_admin());

-- Nenhum acesso para usuários anônimos
revoke all on public.gestores, public.escalas, public.escala_semanas,
              public.escala_marcacoes, public.administradores from anon;
revoke all on public.vw_cobertura_diaria, public.vw_validacao_5x2 from anon;

-- ---------------------------------------------------------------------
-- 9. DADOS INICIAIS (editáveis pelo sistema)
-- ---------------------------------------------------------------------
insert into public.gestores (nome, cargo, horario_entrada, horario_saida, ordem)
select * from (values
  ('Gerente',        'Gerente',        time '08:00', time '17:00', 1),
  ('Operacional',    'Operacional',    time '08:00', time '17:00', 2),
  ('Administrativo', 'Administrativo', time '08:00', time '17:00', 3)
) as v(nome, cargo, horario_entrada, horario_saida, ordem)
where not exists (select 1 from public.gestores);

-- ---------------------------------------------------------------------
-- 10. TORNAR UM USUÁRIO ADMINISTRADOR
-- Crie o usuário em Authentication > Users e depois execute (troque o e-mail):
-- ---------------------------------------------------------------------
-- insert into public.administradores (user_id)
-- select id from auth.users where email = 'SEU_EMAIL_AQUI'
-- on conflict do nothing;
