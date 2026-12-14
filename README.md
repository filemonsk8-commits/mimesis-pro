# MÍMESIS PRO

Protótipo inicial de uma plataforma pedagógica independente.

## Módulos nesta versão
- Visão geral
- Planejamento pedagógico com editor de aulas completas e biblioteca local de lotes
- Organização por turma, série, componente curricular e bimestre
- Edição e exclusão de aulas salvas
- Cadastro de turmas e importação de estudantes por CSV
- Registro local de frequência
- Rascunhos de acompanhamento PEI
- Cadastro de avaliações
- Cadastro manual de gabaritos
- Tela de status da integração SIAP

## Executar
Abra `index.html` em um navegador moderno. Os registros são armazenados no `localStorage` do navegador atual.

## Limitações importantes
- O editor e a biblioteca de planejamentos funcionam localmente; ainda não há backend, autenticação, sincronização entre dispositivos ou banco remoto.
- Não há conexão real com o SIAP nem preenchimento de notas oficiais.
- Não há leitor óptico de cartões-resposta.
- O PEI é apenas um rascunho local; não usar para dados pessoais ou sensíveis nesta versão.
- PWA: manifesto, service worker, cache dos arquivos essenciais, indicador de conexão e botão de instalação implementados nesta etapa.
- A instalação depende de hospedagem HTTPS (por exemplo, GitHub Pages) e de suporte do navegador. O cache offline mantém a interface disponível, mas os dados continuam locais no dispositivo.
- Testes realizados até aqui: validação sintática do JavaScript; testes completos em navegador ainda pendentes.


## Extensão Chrome — primeira etapa

A extensão própria do MÍMESIS PRO está em `extension/` e usa Manifest V3.

### Instalação para testes
1. Baixe ou clone este repositório.
2. No Chrome, abra `chrome://extensions`.
3. Ative **Modo do desenvolvedor**.
4. Clique em **Carregar sem compactação**.
5. Selecione a pasta `extension` deste repositório.
6. Abra o SIAP em `https://siap.educacao.go.gov.br/` e depois abra o ícone da extensão.

### O que esta primeira etapa faz
- Detecta a página do SIAP.
- Tenta identificar escola, turma, série/ano, turno, disciplina, bimestre e avaliação a partir dos rótulos visíveis.
- Tenta localizar uma tabela de estudantes e ler número/nome.
- Guarda a última leitura no armazenamento local da extensão e mostra um resumo no popup.

### Limites desta etapa
- Leitura somente de consulta: não altera campos, não marca frequência e não salva notas.
- A estrutura das páginas do SIAP pode variar; os seletores e regras de leitura precisarão ser ajustados com base em uma página real.
- A extensão ainda não sincroniza com o PWA nem possui backend, autenticação, acesso móvel por QR/código ou envio de resultados.
- Nenhuma API privada do Planeja.PRO/Gabarito PRO é utilizada.
- A leitura ainda precisa ser validada no Chrome, com uma turma de teste e sem dados sensíveis.


## Planejamento independente

O editor permite registrar título, conteúdos, habilidades BNCC, conteúdo personalizado, metodologia, avaliação e observações. Os registros são agrupados automaticamente em lotes por turma, série, componente e bimestre, com recursos para abrir, editar e excluir aulas. Revisa e LEIA permanecem condicionais: seus catálogos não estão integrados e a interface informa os critérios de disponibilidade sem simular materiais existentes. Não há geração automática por IA nesta etapa.


## Conta e sincronização entre dispositivos — etapa inicial

- Projeto Supabase independente: `mimesis-pro`, região São Paulo (`sa-east-1`).
- Autenticação por link enviado ao e-mail; cada dispositivo deve entrar com o mesmo endereço.
- O armazenamento remoto usa a tabela `sync_records`, com políticas RLS vinculadas ao usuário autenticado.
- A primeira sincronização preserva os registros locais e combina os registros remotos por identificador e data de atualização.
- Turmas, estudantes, planejamentos, lotes, frequência, avaliações e gabaritos entram na sincronização.
- Rascunhos de PEI continuam somente no dispositivo nesta etapa, até concluir controles específicos de privacidade.
- O modo local continua disponível sem login; sair da conta não apaga os dados locais.
- A extensão Chrome ainda não está conectada à nuvem; isso será feito depois da validação do login e sincronização do PWA.

### Configuração pendente no painel Supabase

Em **Authentication → URL Configuration**, incluir como URL de redirecionamento:
`https://filemonsk8-commits.github.io/mimesis-pro/`

Conferir também se o provedor **Email** está habilitado. O projeto usa link de acesso por e-mail nesta primeira entrega. A configuração de SMTP próprio poderá melhorar a entrega e o domínio das mensagens.

### Segurança e limites

- Todas as tabelas públicas do banco estão com RLS habilitado.
- A sincronização usa chave publicável no navegador; nenhuma chave secreta ou service-role foi incluída no repositório.
- Os registros remotos são isolados pelo identificador do usuário autenticado.
- Não enviar informações médicas, documentos pessoais ou dados sensíveis de estudantes nesta etapa.
- A integração SIAP permanece em leitura e preparação; o salvamento oficial continua manual.
