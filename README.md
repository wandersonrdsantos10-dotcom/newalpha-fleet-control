# NEWALPHA FLEET CONTROL — fundação do projeto

Esta entrega é o início do código-fonte e da arquitetura. **Não é ainda um sistema de produção**: o Supabase, autenticação real, formulários persistentes, políticas RLS, relatórios e IA ainda precisam ser configurados e testados.

## Requisitos
- Node.js 20.9+
- Conta Supabase

## Executar interface
1. `npm install`
2. Copie `.env.example` para `.env.local`.
3. Preencha `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` com os dados do projeto Supabase.
4. `npm run dev`
5. Abra `http://localhost:3000`.

## Próxima etapa obrigatória
Criar projeto Supabase, aplicar `supabase/migrations/0001_initial_schema.sql`, configurar autenticação e validar as políticas de acesso antes de inserir dados reais.

## Segurança
Nunca coloque `SUPABASE_SERVICE_ROLE_KEY` ou `OPENAI_API_KEY` em variáveis `NEXT_PUBLIC_*` nem no navegador. A NEWALPHA AI deverá operar exclusivamente em rotas server-side com validação de papel MASTER e confirmação explícita antes de alterações.
