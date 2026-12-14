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
