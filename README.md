# PA System

Web app em React + Vite + TypeScript + Tailwind CSS para integração com o banco Supabase descrito em `TABLES_SCHEMA.sql`.

## Requisitos

- Node.js 18+
- Projeto Supabase com Auth habilitado

## Configuração

1. Copie `.env.example` para `.env`:
   ```bash
   cp .env.example .env
   ```

2. Preencha as credenciais do Supabase:
   ```env
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=sua_anon_key
   ```

3. Instale as dependências:
   ```bash
   npm install
   ```

4. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```

5. Abra o endereço exibido no terminal (geralmente `http://localhost:5173`).

## Scripts

- `npm run dev` — inicia o servidor de desenvolvimento.
- `npm run build` — compila o app para produção.
- `npm run preview` — visualiza a build de produção.

## Estrutura

- `src/lib/supabaseClient.ts` — cliente do Supabase.
- `src/pages/Login.tsx` — tela de login com e-mail e senha.
- `src/pages/Dashboard.tsx` — tela inicial após autenticação.
