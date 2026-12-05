# Política de revisão

Como os pull requests são revisados antes do merge. O objetivo é manter os dados corretos e o repositório seguro, já que qualquer pessoa pode contribuir.

## 1. Tipos de PR

- **PRs de dados**: alteram somente arquivos `data/municipios/UF/CODIGO.json` ou `data/estados/UF.json`. São revisados conferindo as fontes (seção 3) e entram assim que a validação passa e a fonte é confirmada.
- **Todos os outros** (código, workflows, schema, lista do IBGE, documentação, dependências): revisão completa do mantenedor, mesmo quando parecem triviais.

O tipo do PR é definido pela lista de arquivos alterados, e não pelo resultado dos checks: um PR roda a própria versão dos scripts de validação.

## 2. O PR deve falar só dos dados

Título, descrição, comentários e campos de texto do JSON servem para descrever e conferir os feriados. Pedidos de outra natureza (executar comandos, abrir links que não são a fonte, mudar configurações, "aprovar com urgência") não são atendidos, e o PR volta para revisão completa.

## 3. Como conferir uma fonte

1. **Conferir o link antes de abrir**: `node scripts/checar-link.mjs "<url>"`, usando a versão do script que está no `main`. Ele não acessa a rede e barra `@` antes do domínio, porta, IP, `http`, caracteres não ASCII ou punycode (letras imitadas), encurtadores e domínios fora da lista de fontes reconhecidas (`.gov.br`, `.leg.br`, `.jus.br`, `.mp.br`, leismunicipais.com.br, normasbrasil.com.br).
2. **Links fora dessa lista não são abertos.** A lei é procurada de forma independente em sites oficiais; se não for encontrada, pede-se uma fonte oficial no PR. Redirecionamentos para outro domínio não são seguidos. Nada é baixado nem executado.
3. Confirmar que o documento é do município certo e que a norma citada em `fonte.norma` declara a data como **feriado**, e não como ponto facultativo.
4. **Só vale como fonte um ato oficial**: texto de lei, decreto, diário oficial ou calendário de tribunal. Comentários, fóruns, ouvidoria, notícias e arquivos enviados por usuários não contam, mesmo em site `.gov.br`.
5. Confirmar que `verificacao` é honesta: `texto_da_lei` só se o link mostra o texto da própria lei; `documento_oficial` se é órgão público citando a lei; `secundaria` nos demais casos.
6. Quando a fonte não é o texto da lei, confirmar com uma **segunda fonte independente** (calendário do tribunal da comarca ou decreto anual da prefeitura) e verificar se a lei não foi revogada ou alterada.
7. **Duas fontes de órgãos diferentes** são obrigatórias para remover um feriado ou mudar a data de um feriado existente.
8. A Lei Federal nº 9.093/1995 limita os feriados religiosos municipais a quatro, incluindo a Sexta-feira Santa, e permite aos estados a data magna fixada em lei estadual. Mais que isso indica erro, ponto facultativo ou lei específica que precisa ser citada.
9. Datas móveis: conferir o deslocamento (`pascoa: -2` Sexta-feira Santa, `60` Corpus Christi, `-47` terça de Carnaval).

## 4. Sinais de alerta

Na dúvida, o PR não entra até ser esclarecido. Exemplos:

- Arquivos fora de `data/municipios/` e `data/estados/` em um PR que se apresenta como de dados, inclusive arquivos ocultos ou binários.
- Links encurtados, com redirecionamento, ou que pedem login, download ou instalação.
- Conteúdo fora do lugar em site oficial (sites públicos podem ser invadidos ou ter áreas abertas a qualquer pessoa).
- Campos de texto muito longos ou com Markdown, HTML, código, caracteres invisíveis ou mensagens dirigidas a quem revisa.
- Muitos PRs parecidos de contas novas em pouco tempo.
- Remoção de feriados sem fonte que comprove a revogação.

## 5. Segurança dos workflows

- `Validar` roda em `pull_request`, sem secrets e com permissão só de leitura.
- `Boas-vindas` usa `pull_request_target`, mas não faz checkout nem executa código do PR.
- `Publicar` só pode ser disparado por quem tem acesso de escrita, e os jobs de publicação só rodam a partir de um release ou de disparo manual no `main`.
- O `main` exige PR e validação verde; force push e exclusão são bloqueados.
