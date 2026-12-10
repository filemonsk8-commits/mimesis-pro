# MÍMESIS PRO — inventário funcional e plano de execução

Atualizado em 10/12/2026. Documento de trabalho baseado na inspeção do repositório atual e dos arquivos locais da extensão Planeja.PRO/Gabarito PRO fornecidos pelo usuário.

## 1. Regra de escopo

MÍMESIS PRO é um projeto independente. Não incorporar código, dados, nomes internos ou dependências dos projetos AXIS e PRAXIS. Não copiar serviços privados, credenciais, tokens ou APIs protegidas do Planeja.PRO/Gabarito PRO. Implementar funcionalidades equivalentes com código próprio e integração autorizada com o SIAP.

## 2. Estado real do repositório

Repositório principal: https://github.com/filemonsk8-commits/mimesis-pro

Já existem:
- PWA estático com navegação por módulos, CSS responsivo, manifesto e service worker.
- Armazenamento local no navegador via localStorage.
- Cadastros locais de turmas e estudantes por CSV.
- Rascunhos de planejamento pedagógico.
- Registro local de frequência.
- Rascunho de acompanhamento PEI.
- Cadastro de avaliações e gabaritos manuais.
- Extensão Chrome Manifest V3.
- Leitor inicial e somente de consulta da página SIAP: tenta obter rótulos, dados de contexto e linhas de estudantes.
- Popup da extensão para exibir a última leitura.

Limitações confirmadas no README e no código:
- Não existe backend, autenticação ou sincronização entre dispositivos.
- A integração SIAP ainda não preenche campos nem grava notas.
- Não há leitor óptico de cartões-resposta.
- PEI é somente rascunho local. Não inserir dados pessoais ou sensíveis reais nesta versão.
- Leitura da página SIAP ainda não foi validada em turma real de teste.
- Testes completos em navegador não foram demonstrados.

## 3. Inventário funcional completo

Legenda:
- **Base local**: existe uma primeira implementação no repositório.
- **Analisar**: foi identificado no levantamento da extensão de referência, mas faltam regras/telas e validação.
- **Projetar**: funcionalidade desejada ainda sem implementação comprovada.
- **Bloqueado por acesso**: requer conta/acesso legítimo ou ambiente de teste.

### A. Planejamento pedagógico
| Recurso | Situação | Próxima entrega |
|---|---|---|
| Planejamento por aula/turma | Base local | Campos estruturados, edição, duplicação e filtros |
| Conteúdo programático | Analisar | Mapear fluxo SIAP e regras de preenchimento |
| Habilidades/competências | Analisar | Catálogo próprio e associação por aula |
| Matriz SAEB | Analisar | Estruturar descritores/habilidades com fonte e versão |
| Eixos e bimestres | Base parcial | Catálogos e filtros consistentes |
| Validação do planejamento | Projetar | Regras de campos obrigatórios e conflitos |
| Preparação de salvamento | Projetar | Prévia e confirmação humana |

### B. Turmas e frequência
| Recurso | Situação | Próxima entrega |
|---|---|---|
| Cadastro de turma | Base local | Edição, arquivamento e validação |
| Importação CSV de alunos | Base local | Cabeçalhos, delimitadores, acentos, duplicidades e prévia |
| Associação aluno/turma | Base local simples | Identificadores estáveis e histórico de transferência |
| Leitura da lista no SIAP | Protótipo na extensão | Testar seletores em página autorizada |
| Frequência local | Base local | Edição, justificativas e relatórios |
| Preparação de frequência SIAP | Projetar | Somente depois de mapear o fluxo e validar segurança |

### C. PEI e inclusão
| Recurso | Situação | Próxima entrega |
|---|---|---|
| Rascunho PEI | Base local | Modelo estruturado, histórico e exportação |
| Acompanhamento individual | Projetar | Metas, estratégias, evidências e revisão |
| Privacidade e controle de acesso | Bloqueado por backend | Não usar dados reais até haver autenticação, autorização, proteção e política de retenção |

### D. Avaliações, redação e indicadores
| Recurso | Situação | Próxima entrega |
|---|---|---|
| Cadastro de avaliação | Base local | Tipos, pesos, períodos e edição |
| Correção de redação | Analisar | Mapear critérios, lotes, escalas e regras |
| Conversão de notas | Projetar | Regras configuráveis e rastreáveis |
| Indicador abaixo de 6 | Analisar | Identificar regra exata e contexto do SIAP |
| Associação correção/aluno | Analisar | Correspondência segura e fila de pendências |

### E. Gabarito e provas
| Recurso | Situação | Próxima entrega |
|---|---|---|
| Cadastro manual de gabarito | Base local | Editor visual e validação da quantidade |
| Importação de resultados CSV/XLSX | Projetar | Importador com mapeamento e prévia |
| Associação de alunos | Projetar | Número/matrícula + nome, duplicidades e pendências |
| Cálculo de acertos/notas | Projetar | Regras por questão, peso e anulação |
| Leitura óptica por fotografia | Projetar; implementação de referência não localizada nos arquivos locais analisados | Obter modelo de cartão autorizado e desenvolver/calibrar leitor |
| Marcações duvidosas/rasuras | Projetar | Confiança por questão e revisão humana |
| Modo questão a questão | Referência identificada na integração SIAP | Implementar adaptador próprio após testes |

### F. Integração SIAP e extensão
| Recurso | Situação | Próxima entrega |
|---|---|---|
| Detecção de página SIAP | Protótipo | Teste no Chrome |
| Leitura de contexto/turma | Protótipo | Comparar leitura com dados visíveis |
| Leitura de estudantes | Protótipo | Testar paginação, transferidos e linhas bloqueadas |
| Preenchimento assistido | Não implementado | Projetar adaptador por página e simulação |
| Salvamento oficial | Não implementado | Exigir ação explícita do professor |
| Proteção contra página/turma alterada | Projetar | Assinatura de contexto e validação imediatamente antes da ação |

## 4. Prioridade de execução

1. **P0 — Segurança e qualidade da base:** revisar persistência local, validação de entrada, exportação/backup e tratamento de dados. Manter PEI com dados fictícios até existir backend seguro.
2. **P1 — Importação confiável:** CSV robusto, prévia, correção de cabeçalhos, duplicidades e associação de alunos.
3. **P2 — Avaliação funcional:** cadastro de avaliações, editor de gabarito, importação de resultados, cálculo e relatório de pendências.
4. **P3 — Integração SIAP somente leitura:** testar e corrigir detecção de página, contexto e roster.
5. **P4 — Planejamento e frequência:** ampliar cadastros e mapear regras oficiais antes de qualquer escrita.
6. **P5 — PEI e redação:** implementar depois de definir proteção de dados e regras pedagógicas.
7. **P6 — Leitor óptico:** especificar cartão, geometria, calibração, detecção de confiança e revisão humana.
8. **P7 — Backend, autenticação e sincronização:** escolher arquitetura, política de dados, controle de acesso, logs e recuperação.

## 5. Critérios de aceite mínimos

- Nenhuma operação oficial no SIAP sem prévia e confirmação explícita do professor.
- Nunca salvar nota/frequência automaticamente nesta fase.
- Se turma, avaliação ou lista mudar durante a operação, cancelar e pedir nova leitura.
- Aluno duplicado, não identificado, transferido ou bloqueado deve ficar pendente; nunca adivinhar associação.
- Importações devem mostrar amostra e resumo antes de gravar.
- Erros devem ser recuperáveis e não apagar dados existentes.
- Dados PEI e outros dados sensíveis não devem ser usados em armazenamento local sem proteção adequada.
- Testes com dados fictícios antes de qualquer turma real.

## 6. Pendências externas legítimas

- Acesso autorizado ao SIAP em turma de teste para validar a extensão de leitura.
- Acesso legítimo ao Gabarito PRO para observar funcionalidades disponíveis na plataforma, se o usuário quiser comparar o fluxo. Não é requisito para desenvolver leitor próprio.
- Modelo de cartão-resposta efetivamente utilizado para desenvolver e calibrar OMR.
- Decisão técnica futura sobre backend e autenticação antes de armazenar dados reais/sensíveis.

## 7. Próximo ciclo

O próximo ciclo de código deve priorizar o importador CSV e o fluxo de avaliação/gabarito, pois são funções que podem ser testadas localmente com dados fictícios, sem acesso ao SIAP ou ao Gabarito PRO.
