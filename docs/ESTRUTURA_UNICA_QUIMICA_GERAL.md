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

O esquema tipado, isoladamente, não comprova quais componentes React carregam e salvam esses dados. Antes de implementar, localizar todos os usos dessas tabelas e confirmar a fonte efetiva de cada tela.

## Estrutura curricular acordada

Organizar Química Geral em 14 módulos independentes, preservando o conteúdo existente e distribuindo-o por assunto. A lista final dos títulos e a associação dos itens legados devem ser revisadas com o professor antes da migração. Química Orgânica permanece como disciplina/curso independente.

## Modelo funcional esperado

1. Um serviço/repositório curricular compartilhado carrega a estrutura e o conteúdo do curso.
2. Modo de Edição e Área de Aprendizagem consomem o mesmo serviço e os mesmos IDs.
3. O professor altera rascunhos; publicar atualiza a versão visível aos alunos.
4. Ordenação hierárquica explícita: disciplina > módulo > tópico > subtópico.
5. Número hierárquico é calculado na interface a partir da ordem; não usar texto numerado como chave primária.
6. Itens legados sem correspondência ficam preservados e aparecem em relatório de revisão, nunca descartados silenciosamente.
7. O checklist 42/42 mede completude editorial, não deve ser apresentado como prova de sincronização da estrutura.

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

## Bloqueio técnico atual

O acesso GitHub disponível confirmou o esquema tipado, mas não disponibilizou uma listagem completa da árvore de arquivos nem o ambiente Lovable/Supabase conectado. Portanto, este commit registra o plano seguro; **não executa alterações no banco nem afirma que a interface foi atualizada**. A implementação de código exige acesso aos componentes/rotas relevantes e a confirmação de que este repositório é o código publicado pelo projeto Base Remix.
