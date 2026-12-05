# Publicação (para mantenedores)

Tudo roda no GitHub Actions. Nenhum token fica no repositório depois da configuração inicial.

## Lançar uma versão

1. Atualize `version` em `packages/js/package.json` e `packages/python/pyproject.toml` (as duas iguais).
2. Crie um release no GitHub com a tag `vX.Y.Z`, **ou** dispare o workflow **Publicar** manualmente em *Actions* (ele cria o release sozinho).
3. O workflow **Publicar** confere as versões, valida os dados, roda os testes e publica no npm e no PyPI.

## Configuração única (dono do repositório)

### PyPI (dá para fazer tudo pelo navegador)

1. Crie uma conta em pypi.org e ative o 2FA.
2. Em *Your account > Publishing > Add a new pending publisher*, preencha:
   - PyPI project name: `feriados-municipais-brasil` (o nome `feriados-municipais-br` no PyPI pertence a outra pessoa; o import continua `feriados_municipais_br`)
   - Owner: `phsa7` · Repository: `feriados-municipais-br`
   - Workflow name: `publicar.yml` · Environment name: `pypi`
3. Pronto. O primeiro release cria o projeto no PyPI.

### npm

O npm só deixa configurar trusted publishing em pacote que já existe, então a primeira publicação usa um token temporário:

1. Crie uma conta em npmjs.com e ative o 2FA.
2. Crie um *Granular Access Token* com permissão de leitura e escrita para publicar pacotes, validade curta (7 dias).
3. No GitHub, em *Settings > Secrets and variables > Actions*, crie o secret `NPM_TOKEN` com esse token.
4. Faça o primeiro release (`v0.1.0`). O pacote é criado no npm.
5. Em npmjs.com, no pacote `feriados-municipais-br` > *Settings > Trusted publishing*, adicione GitHub Actions com owner `phsa7`, repositório `feriados-municipais-br`, workflow `publicar.yml` e environment `npm`.
6. Apague o secret `NPM_TOKEN` e revogue o token. A partir daí, a publicação usa só OIDC.

Observação: uma configuração de trusted publishing nova que não for usada em 48 horas expira. Se isso acontecer, é só recriá-la e fazer o release logo depois.

### GitHub Pages (API estática)

Quando o repositório for público: *Settings > Pages > Source: GitHub Actions*. O workflow **API estática** publica a cada mudança em `data/`.
