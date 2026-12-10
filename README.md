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
