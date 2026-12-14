# Estrutura curricular única — Química Geral

## Objetivo

Corrigir a divergência entre o Modo de Edição e a Área de Aprendizagem, adotando uma única fonte de verdade para a estrutura curricular. O professor edita/publica; o aluno consulta a mesma estrutura publicada.

## Regras obrigatórias de preservação

- Não apagar, sobrescrever em massa ou recriar os 42 itens existentes.
- Não excluir cursos, aulas, tentativas, matrículas, conclusões, usuários, avaliações ou registros de jogos.
- Não alterar URL/chaves/credenciais do Supabase neste trabalho.
- Não mover conteúdo de Química Orgânica para Química Geral; manter a disciplina/cursos separados.
- Antes de qualquer migração de dados: export/backup, contagem por curso, relatório de órfãos e plano de rollback.
- Preservar IDs estáveis sempre que possível; renumeração deve ser apenas apresentação, nunca identidade do registro.

## Descobertas do esquema atual

O tipo gerado em `src/integrations/supabase/types.ts` declara:
- `courses`: cadastro do curso/disciplina (inclui `title`, `area`, `discipline_key`, `published`).
- `course_lessons`: aulas vinculadas a `course_id`, com `title`, `content` e `order_index`.
- `topic_overrides`: conteúdo editorial por `slug`, incluindo `title`, `lesson`, `formal`, `simple`, `subtopics`, `materials`, `curiosities`, `daily_life`, `examples`, `exercises`, `published` e `updated_at`.
- `lesson_completions`: progresso do aluno vinculado a `course_lessons.id`.

A auditoria dos componentes confirmou os fluxos:
- `TopicoDetalhe.tsx` carrega `topic_overrides` por `slug` e monta a visualização do conteúdo.
- `SubtopicsDialog.tsx` carrega e salva `subtopics`, `slide_deck` e `section_images` no mesmo registro de `topic_overrides`.
- `courseStructure.ts` converte a estrutura salva em slides e atividades; `courseModules.ts` agrupa os itens por `moduleStart`; `CourseModulePlayer.tsx` apresenta o conteúdo e os questionários ao estudante.
- `CursoDetalhe.tsx` usa `course_lessons.id` para navegação e conclusões em `lesson_completions`. Esses IDs não podem ser recriados nem alterados.
  
Assim, a edição e a aprendizagem de cada tópico já convergem para o registro editorial compartilhado; a tabela `course_lessons` continua sendo o índice de aulas do curso e precisa manter seus IDs para preservar o progresso.

## Estrutura curricular acordada

Organizar Química Geral em 14 módulos independentes, preservando o conteúdo existente e distribuindo-o por assunto. A lista final dos títulos e a associação dos itens legados devem ser revisadas com o professor antes da migração. Química Orgânica permanece como disciplina/curso independente.

## Organização dos 14 módulos de Química Geral 2027

1. Fundamentos e história da Química
2. Matéria, corpo, objeto, energia e propriedades
3. Estados físicos, transformações e sistemas materiais
4. Estrutura atômica e modelos atômicos
5. Tabela periódica e propriedades periódicas
6. Ligações químicas, geometria e polaridade
7. Funções inorgânicas e aplicações
8. Reações químicas, leis ponderais e estequiometria
9. Soluções, solubilidade e propriedades coligativas
10. Gases e transformações gasosas
11. Termoquímica e energia nas reações
12. Cinética e equilíbrio químico
13. Oxirredução e eletroquímica
14. Química nuclear, ambiental e sustentabilidade

A divisão final dos 42 itens deve preservar os IDs e o conteúdo que já existem no registro real. A fixture automatizada usa 3 itens por módulo apenas para testar a capacidade estrutural; ela não substitui nem recria os 42 itens da base.

## Modelo funcional esperado

1. Um serviço/repositório curricular compartilhado carrega a estrutura e o conteúdo do curso.
2. Modo de Edição e Área de Aprendizagem consomem o mesmo serviço e os mesmos IDs.
3. O professor altera rascunhos; publicar atualiza a versão visível aos alunos.
4. Ordenação hierárquica explícita: disciplina > módulo > tópico > subtópico.
5. Número hierárquico é calculado na interface a partir da ordem; não usar texto numerado como chave primária.
6. Itens legados sem correspondência ficam preservados e aparecem em relatório de revisão, nunca descartados silenciosamente.
7. O checklist 42/42 mede completude editorial, não deve ser apresentado como prova de sincronização da estrutura.

## Alterações de código já preparadas nesta branch

- Ao abrir uma árvore parcialmente convertida, o conteúdo textual, a imagem e o vídeo dos slides legados são hidratados nos nós da estrutura, evitando que o editor abra campos vazios e que uma gravação posterior apague o material anterior.
- A migração só é considerada concluída quando existe o marcador persistido `__course_structure = "1"`; encontrar apenas um nó com `unified` não é suficiente.
- Slides e itens antigos sem vínculo continuam sendo incorporados como nós independentes, em vez de desaparecerem da visualização.
- Testes de regressão cobrem recuperação de conteúdo/mídia legados e uma estrutura com 14 módulos, 42 itens e 42 questões de encerramento.
- A migration `20261213180000_expand_quimica_geral_course.sql` tinha uma referência SQL inválida a `v.mod_title`, que não existia na lista de colunas do `VALUES`. A projeção foi corrigida com um `CASE` para os 14 títulos de módulo. A seleção do curso também foi restringida a um único curso cujo título contenha “Química Geral 2027”; se não houver exatamente um, a migration falha sem escolher outro curso nem criar um curso duplicado.

## Plano de implementação seguro

### Fase A — auditoria (sem escrita no banco)
- Localizar componentes/rotas do Modo de Edição e da Área de Aprendizagem.
- Rastrear queries e mutations para `courses`, `course_lessons` e `topic_overrides`.
- Confirmar o curso de Química Geral pelo ID e discipline_key, sem depender apenas do título.
- Exportar e contar os 42 itens e suas relações atuais.
- Produzir mapa de duplicidades, itens sem pai e conteúdo de Química Orgânica indevidamente associado.

### Fase B — estrutura e migração aditiva
- Criar migration versionada e reversível somente após auditoria.
- Preferir campos/tabela de hierarquia aditivos com IDs estáveis e parent_id/order_index, caso o esquema atual não represente os níveis.
- Mapear cada item legado a um nó; não deletar nem fundir registros automaticamente.
- Manter os dados editoriais existentes de `topic_overrides` associados aos slugs originais até validar o novo mapeamento.
- Garantir RLS para professor/editor e leitura apenas do conteúdo publicado para aluno.

### Fase C — interface e fonte única
- Criar hook/serviço compartilhado para carregar a árvore curricular.
- Fazer Modo de Edição e Área de Aprendizagem renderizarem a mesma árvore.
- Permitir editar, reordenar, mover e publicar sem duplicar registros.
- Mostrar estado de rascunho/publicado e data real de atualização.

### Fase D — testes de aceitação
- Os 42 itens continuam presentes antes/depois, com IDs e conteúdos preservados.
- Alterar um tópico no editor e salvar; recarregar e confirmar persistência.
- Publicar e confirmar que o aluno vê exatamente o mesmo tópico e hierarquia.
- Rascunhos não publicados não aparecem para alunos.
- Química Orgânica não aparece dentro de Química Geral.
- Conclusões/progresso do aluno continuam ligados aos mesmos IDs.
- Testar RLS com perfis de professor e aluno.
- Build, lint e testes passam; migration pode ser revertida.

## Validação técnica atualizada — 14/12/2026

- GitHub Actions executou o workflow **Química Geral 2027 — validação** no HEAD `58b940f9dc6224b575a64247868912019a1a7d9f`; execução #30 concluída com sucesso.
- O resultado confirma que a suíte automatizada configurada no workflow e o build passaram nesse commit.
- Isso não substitui a inspeção dos 42 registros reais nem a validação de RLS, autenticação, Storage e permissões no Supabase conectado.
- A migration permanece apenas versionada; não foi executada no banco remoto.
- A branch continua separada de `main`; não houve publicação em produção.

## Validação ainda necessária antes de aplicar no curso

- O conteúdo e os 42 itens reais do curso `1 Química Geral 2027` ainda não foram lidos diretamente do Supabase; não há uma conexão de banco disponível nesta sessão.
- A migration corrigida ainda não foi executada. Antes disso, é necessário conferir o resultado da consulta de pré-validação: curso encontrado, aulas por módulo, total de módulos, total de itens e vínculos com conclusões dos estudantes.
- O repositório não apresentou execuções de GitHub Actions para esta branch. Portanto, os testes e o build ainda não foram executados neste ambiente.
- A branch do GitHub está atualizada, mas a branch sincronizada internamente pelo Lovable não foi confirmada. Nenhuma alteração foi mesclada em `main` ou publicada em produção.

**Não afirmar que os 42 itens reais foram validados nem que o curso foi atualizado no banco até executar a pré-validação e os testes no ambiente conectado.**
