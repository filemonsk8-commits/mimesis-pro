# MÍMESIS PRO

Protótipo inicial de uma plataforma pedagógica independente.

## Módulos nesta versão
- Visão geral
- Planejamento pedagógico
- Cadastro de turmas e importação de estudantes por CSV
- Registro local de frequência
- Rascunhos de acompanhamento PEI
- Cadastro de avaliações
- Cadastro manual de gabaritos
- Tela de status da integração SIAP

## Executar
Abra `index.html` em um navegador moderno. Os registros são armazenados no `localStorage` do navegador atual.

## Limitações importantes
- Não há backend, autenticação, sincronização entre dispositivos ou banco remoto.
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
