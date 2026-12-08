# ESCALA GERENCIAL 5x2

Sistema web para montar e acompanhar escalas gerenciais no regime **5x2** (5 dias de trabalho e 2 folgas por semana), com rodízio de 3 semanas, cobertura diária automática, validação da regra 5x2 e impressão em A4 paisagem.

**Tecnologias:** React (JavaScript) + Vite, Tailwind CSS, React Router, Supabase (Postgres, Auth e RLS). Pronto para GitHub e Vercel.

---

## 1. Configurar o Supabase

1. Crie um projeto em <https://supabase.com>.
2. Abra **SQL Editor**, cole todo o conteúdo de [`supabase/schema.sql`](supabase/schema.sql) e clique em **Run**. Isso cria:
   - as tabelas `gestores`, `escalas`, `escala_semanas`, `escala_marcacoes` e `administradores`;
   - as chaves estrangeiras, índices e gatilhos de `updated_at`;
   - as políticas **RLS** (usuários autenticados leem; só administradores alteram);
   - as views `vw_cobertura_diaria` e `vw_validacao_5x2`;
   - os 3 gestores iniciais (Gerente, Operacional, Administrativo), que podem ser editados.
3. Em **Authentication → Users → Add user**, crie o usuário administrador (marque *Auto Confirm User*).
4. Torne esse usuário administrador, no SQL Editor:

   ```sql
   insert into public.administradores (user_id)
   select id from auth.users where email = 'SEU_EMAIL_AQUI'
   on conflict do nothing;
   ```

   Sem este passo o usuário consegue entrar, mas fica em **modo somente leitura**.

5. (Recomendado) Em **Authentication → Sign In / Providers**, desative *Allow new users to sign up*, para que ninguém crie contas sozinho.

## 2. Rodar localmente

```bash
npm install
cp .env.example .env.local   # no Windows: copy .env.example .env.local
# edite .env.local com a URL e a chave anon (Project Settings → API)
npm run dev
```

Acesse <http://localhost:5173>.

> Use apenas a chave **anon/publishable** no frontend. Ela é pública por natureza; quem protege os dados são as políticas RLS. **Nunca** use a chave `service_role` no frontend.

## 3. Publicar no Vercel

1. Envie o projeto para um repositório no GitHub.
2. No Vercel, **Add New → Project** e importe o repositório (o framework Vite é detectado automaticamente).
3. Em **Environment Variables**, cadastre `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
4. Clique em **Deploy**. O arquivo `vercel.json` já redireciona as rotas do React Router para o `index.html`.
5. No Supabase, em **Authentication → URL Configuration**, informe a URL do Vercel em *Site URL*.

## 4. Como usar

- **Gestores:** cadastre, edite, inative ou exclua gestores (nome, função, horários, situação e ordem na escala).
- **Nova Escala:** escolha o nome, a data inicial (ajustada para a segunda-feira), os gestores e a montagem inicial (rodízio sugerido, folga no fim de semana ou tudo como trabalho).
- **Editar:** clique em qualquer dia para alternar entre **T** (Trabalho) e **F** (Folga). A cobertura e a validação 5x2 são atualizadas na hora, e cada clique é salvo automaticamente no banco.
- **Copiar semana anterior:** copia as marcações da semana anterior para a semana atual.
- **Repetir rodízio:** cria uma **nova** escala para o período seguinte, com o mesmo padrão de 3 semanas.
- **Duplicar / Excluir:** disponíveis na lista de escalas e dentro da escala.
- **Situação:** *Rascunho*, *Publicada* ou *Arquivada*. Escalas publicadas ou arquivadas ficam com a edição bloqueada até você clicar em **Desbloquear para editar**. O sistema nunca altera automaticamente uma escala existente: copiar e repetir sempre criam escalas novas.
- **Imprimir escala:** gera o documento em A4 paisagem com as 3 semanas, a cobertura e a legenda. Para gerar o PDF, escolha *Salvar como PDF* na janela de impressão e ative *Gráficos de segundo plano* para manter as cores.

## 5. Estrutura

```
src/
  lib/          supabase.js, datas.js, escala.js (regras 5x2 e cobertura), erros.js
  services/     gestoresService.js, escalasService.js (acesso ao Supabase)
  contexts/     AuthContext.jsx, ToastContext.jsx
  components/   ui/ (botões, modais, campos...), escala/ (tabela, legenda, impressão...), gestores/
  pages/        Login, Dashboard, Escalas (histórico), EscalaEditor, Gestores
supabase/
  schema.sql    estrutura completa do banco
```
