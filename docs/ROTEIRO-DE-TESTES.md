# MÍMESIS PRO — roteiro de testes de aceitação

Usar exclusivamente dados fictícios até que a arquitetura de segurança e proteção de dados esteja pronta.

## PWA e navegação
- [ ] Abrir a página inicial em desktop e celular.
- [ ] Navegar por todos os módulos sem erro no console.
- [ ] Confirmar instalação em HTTPS.
- [ ] Confirmar abertura offline e atualização do cache.
- [ ] Confirmar que a interface informa claramente que os dados são locais.

## Turmas e importação
- [ ] Criar turma fictícia.
- [ ] Importar CSV com cabeçalho e sem cabeçalho.
- [ ] Importar CSV separado por vírgula e ponto e vírgula.
- [ ] Validar acentos, nomes compostos e campos entre aspas.
- [ ] Detectar linhas vazias, número repetido e aluno duplicado.
- [ ] Exibir prévia e contagem antes de confirmar.
- [ ] Cancelar importação sem alterar os registros.
- [ ] Exportar/recuperar cópia de segurança quando esse recurso for implementado.

## Planejamento e frequência
- [ ] Criar, editar e consultar planejamento.
- [ ] Filtrar por turma, bimestre e componente.
- [ ] Registrar frequência de turma fictícia.
- [ ] Alterar frequência já registrada sem duplicar a chamada.
- [ ] Conferir totais de presentes e ausentes.

## Avaliações e gabarito
- [ ] Criar avaliação com quantidade definida de questões.
- [ ] Impedir gabarito com quantidade divergente.
- [ ] Validar alternativas inválidas e respostas em branco.
- [ ] Importar resultados com alunos identificados e não identificados.
- [ ] Detectar duplicidades e apresentar pendências.
- [ ] Conferir cálculo de acertos e nota com casos de teste conhecidos.
- [ ] Não enviar qualquer dado ao SIAP nesta etapa.

## Extensão SIAP — leitura somente
- [ ] Instalar extensão em perfil de teste do Chrome.
- [ ] Abrir página autorizada do SIAP com dados fictícios ou ambiente de teste.
- [ ] Confirmar página, turma, disciplina, bimestre e avaliação detectados.
- [ ] Comparar a lista lida com a lista visível.
- [ ] Testar lista vazia, tabela diferente e página não reconhecida.
- [ ] Confirmar que a extensão não altera campos, frequência ou notas.
- [ ] Confirmar que não captura senha, token ou conteúdo de autenticação.

## Segurança e privacidade
- [ ] Não inserir dados pessoais reais no protótipo local.
- [ ] Verificar que a tela PEI mantém aviso de protótipo.
- [ ] Revisar persistência local e mecanismo de limpeza/exportação antes de uso real.
- [ ] Revisar permissões da extensão para manter somente as necessárias.
- [ ] Testar falha de leitura sem perda dos registros locais.
