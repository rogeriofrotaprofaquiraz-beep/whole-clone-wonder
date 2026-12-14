# ELEMENTAL HEROES — decisão e plano de backend

**Status:** avaliação técnica; nenhuma migração executada.  
**Projeto/repositório:** whole-clone-wonder  
**Data da avaliação:** 14/12/2026

## Decisão técnica

O código atual utiliza o cliente `@supabase/supabase-js`, com URL e chave pública fornecidas por variáveis de ambiente (`VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`). O arquivo `supabase/config.toml` também contém um identificador de projeto Supabase.

A documentação de Lovable consultada nesta avaliação informa que a migração de um projeto já conectado a um Supabase externo para Lovable Cloud não é suportada atualmente e recomenda continuar usando a integração Supabase existente. O ícone Cloud do editor aparece em todos os projetos; é o painel Cloud que identifica o backend efetivamente conectado.

**Conclusão:** não ativar Lovable Cloud neste projeto como tentativa de migração. Não alterar variáveis de ambiente, configuração, cliente Supabase ou conexão do projeto. Ativar Cloud sem suporte de migração pode criar um backend distinto e não transfere automaticamente tabelas, registros, usuários, arquivos, políticas ou funções.

## Estado preservado

- O backend Supabase atualmente configurado permanece como fonte de dados.
- Nenhuma migração SQL foi executada.
- Nenhum registro, usuário, senha, arquivo ou progresso de estudante foi exportado, alterado ou apagado.
- Nenhuma variável de ambiente ou chave foi alterada.
- Nenhuma publicação foi realizada.

## Inventário técnico conhecido

O código utiliza `@supabase/supabase-js` e lê:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

O esquema tipado inclui, entre outras, tabelas relacionadas a cursos, aulas, substituições de tópicos e conclusão de aulas. Os IDs das aulas são referenciados pelo histórico de conclusão e devem permanecer estáveis.

O inventário do código não substitui uma inspeção do banco real. Ainda é necessário confirmar contagens, políticas RLS, funções, triggers, buckets/arquivos, provedores de autenticação, segredos e integrações diretamente no ambiente de origem.

## Caminho recomendado

1. Manter o Supabase externo conectado e funcionando.
2. Fazer backup completo do banco e dos arquivos; guardar exportações de autenticação em local seguro e restrito.
3. Registrar contagem de linhas por tabela e validar relacionamentos, especialmente IDs de aulas e registros de conclusão.
4. Se o objetivo de gestão centralizada continuar, avaliar com o suporte Lovable se existe um procedimento oficialmente suportado para mover um Supabase externo para Lovable Cloud. Não executar a troca sem resposta/documentação específica para esse sentido de migração.
5. Se não houver procedimento suportado, permanecer no Supabase externo. É a alternativa oficialmente recomendada para projetos já conectados.
6. Qualquer migração futura deve ocorrer em projeto de teste separado, com cópia dos dados, autenticação, storage, RLS, funções, triggers e segredos, seguida de testes de professor/aluno e reconciliação integral.
7. Só planejar a troca de produção após aprovação explícita, plano de reversão testado e confirmação de paridade dos dados.

## Critérios obrigatórios antes de qualquer troca

- [ ] Backup restaurável do banco de origem.
- [ ] Backup dos objetos de todos os buckets.
- [ ] Inventário e restauração de esquema, índices, constraints, RLS, triggers e funções.
- [ ] Plano de autenticação e teste de login de usuários existentes.
- [ ] Segredos e provedores externos reconfigurados.
- [ ] Contagem de linhas idêntica por tabela.
- [ ] Integridade referencial e IDs de aulas/conclusões preservados.
- [ ] Testes de professor, estudante, conteúdo, progresso e permissões aprovados.
- [ ] Plano de reversão testado.
- [ ] Autorização explícita para a mudança de produção.

## Referências

- Supabase Knowledge Base — identificação do backend Lovable Cloud ou Supabase: https://supabase.com/kb/troubleshooting/identify-lovable-cloud-or-supabase-backend
- Lovable Cloud — documentação/FAQ consultada para a limitação de migração de Supabase externo para Cloud: https://docs.lovable.dev/

## Inventário do repositório (leitura da branch de desenvolvimento)

Levantamento estático realizado em 14/12/2026. Estes números descrevem o código versionado, não o conteúdo real do banco conectado:

- 65 tabelas declaradas em `src/integrations/supabase/types.ts`.
- 6 tipos/enums declarados no arquivo de tipos.
- 57 arquivos SQL em `supabase/migrations/`.
- 43 arquivos SQL em `drizzle/migrations/`.
- 8 diretórios de funções em `supabase/functions/` (incluindo funções compartilhadas).
- O cliente frontend é criado por `@supabase/supabase-js` e depende de `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`.
- `supabase/config.toml` declara um identificador de projeto Supabase. Isso identifica a configuração do repositório, mas não prova sozinho qual projeto está ativo no ambiente Lovable.

### Limites do inventário

Não foi feita conexão administrativa ao banco de produção. Portanto, não foram confirmados:
- número real de linhas por tabela;
- schema efetivamente aplicado versus migrations locais;
- usuários em Auth, provedores e métodos de recuperação de senha;
- buckets e quantidade/tamanho de objetos no Storage;
- conteúdo de secrets, variáveis do projeto Lovable, Edge Function secrets;
- políticas RLS, grants, triggers, cron jobs e extensões ativas no projeto remoto.

Esses itens exigem leitura autenticada e controlada no painel do Supabase/Lovable ou exportação administrativa autorizada. Não compartilhar service_role keys, senhas ou tokens no chat.

### Observações de segurança e validação

- A árvore Git contém um arquivo `.env` versionado com variáveis de configuração frontend. Os nomes identificados são `VITE_SUPABASE_PROJECT_ID`, `VITE_SUPABASE_PUBLISHABLE_KEY` e `VITE_SUPABASE_URL`; valores não são reproduzidos neste documento. Como são variáveis `VITE_`, não devem conter segredos privilegiados. Fazer revisão do histórico do repositório e confirmar que nenhuma chave `service_role`, senha ou token foi incluído. Se houver qualquer credencial privilegiada no histórico, revogar/rotacionar imediatamente e remover o histórico com procedimento seguro.
- O PR #1 permanece aberto em modo draft e não foi mesclado.
- A validação automatizada associada ao commit `477e3ae` terminou com falha: 333 de 334 testes passaram; uma asserção em `src/lib/courseStructure.test.ts` falhou no caso de reabrir checklist/subtópicos sem duplicação. Isso deve ser corrigido e a suíte repetida antes de mesclar o PR. Não é evidência de falha de migração do banco.
- O arquivo `supabase/migrations/20261213180000_expand_quimica_geral_course.sql` está versionado na branch de desenvolvimento. Não foi aplicado ao banco remoto e não deve ser executado sem revisão, backup e autorização própria.

## Próxima ação segura

Solicitar uma exportação/backup administrativo do Supabase atual e um inventário remoto de tabelas, RLS, Auth, Storage e funções. Comparar esse inventário com os arquivos versionados antes de desenhar qualquer transferência. Até lá, manter o backend atual e não alterar as variáveis de conexão.
