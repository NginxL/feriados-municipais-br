# Como contribuir

Obrigado por ajudar! O objetivo é ter os feriados municipais de todos os 5.571 municípios do Brasil, **cada um com a lei que o institui**. A forma mais útil de contribuir é adicionar a sua cidade, e dá para fazer tudo pelo navegador, sem instalar nada.

## Adicionar uma cidade em 5 passos

1. **Escolha a cidade.** Veja na [lista de municípios que faltam](https://phsa7.github.io/feriados-municipais-br/faltantes/) se ela ainda falta. Para evitar trabalho em dobro, comente na issue da cidade (se houver) dizendo que vai fazer.
2. **Ache a lei.** Procure a lei municipal que define os feriados. Bons lugares:
   - site da Câmara Municipal ou da Prefeitura (busca por "feriados municipais");
   - Diário Oficial do município;
   - [leismunicipais.com.br](https://leismunicipais.com.br);
   - calendários de feriados de tribunais (TJ, TRT, TRF, TRE), que costumam citar a lei de cada comarca.
3. **Ache o código IBGE.** Procure a cidade em [data/ibge/municipios.csv](data/ibge/municipios.csv). Ex.: Campinas é `3509502`, UF `SP`.
4. **Crie o arquivo.** No GitHub, abra a pasta `data/municipios/SUA_UF/` e clique em *Add file > Create new file*. Nomeie como `CODIGO_IBGE.json` (ex.: `data/municipios/SP/3509502.json`). Use o modelo abaixo.
5. **Abra o PR.** O GitHub cria um fork e um pull request para você. A validação automática roda em instantes e, se algo estiver errado, a mensagem diz exatamente o quê.

## Modelo de arquivo

```json
{
  "$schema": "../../../schema/municipio.schema.json",
  "ibge": 3550308,
  "municipio": "São Paulo",
  "uf": "SP",
  "feriados": [
    {
      "nome": "Aniversário da Cidade de São Paulo",
      "data": "01-25",
      "fonte": {
        "norma": "Lei Municipal nº 14.485, de 19 de julho de 2007, art. 10",
        "url": "https://saopaulo.sp.leg.br/iah/fulltext/leis/L14485.pdf",
        "verificacao": "texto_da_lei",
        "consultado_em": "2026-12-05"
      }
    },
    {
      "nome": "Corpus Christi",
      "pascoa": 60,
      "fonte": {
        "norma": "Lei Municipal nº 14.485, de 19 de julho de 2007, art. 10",
        "url": "https://saopaulo.sp.leg.br/iah/fulltext/leis/L14485.pdf",
        "verificacao": "texto_da_lei",
        "consultado_em": "2026-12-05"
      }
    }
  ]
}
```

### Campos

| Campo | O que é |
|---|---|
| `ibge` | Código IBGE de 7 dígitos (igual ao nome do arquivo). |
| `municipio`, `uf` | Nome e UF exatamente como em `municipios.csv`. |
| `feriados[].nome` | Nome do feriado. |
| `feriados[].data` | Feriado de data fixa, no formato `MM-DD`. Ex.: `"12-08"`. |
| `feriados[].pascoa` | Feriado móvel, em dias a partir do Domingo de Páscoa. Sexta-feira Santa = `-2`, Corpus Christi = `60`, terça de Carnaval = `-47`. Use `data` **ou** `pascoa`, nunca os dois. |
| `feriados[].desde` / `ate` | Opcional. Ano em que o feriado passou a valer ou deixou de valer. |
| `fonte.norma` | Número e data da lei (e artigo, se puder). |
| `fonte.url` | Link onde a lei pode ser conferida. |
| `fonte.verificacao` | `texto_da_lei` se o link é o texto da própria lei; `documento_oficial` se é um documento de órgão público que cita a lei (decreto, portaria de tribunal); `secundaria` se é imprensa ou outro site. |
| `fonte.consultado_em` | Dia em que você conferiu o link, `AAAA-MM-DD`. |
| `fonte.observacao` | Opcional. Qualquer contexto útil. |

## Regras de qualidade

- **Só feriados, não pontos facultativos.** Aniversário da cidade só entra se a lei diz que é feriado.
- **Toda data precisa de fonte.** Sem lei, sem feriado. Na dúvida, abra uma issue em vez de chutar.
- **Inclua o que a lei municipal diz**, mesmo que coincida com um feriado nacional (ex.: Finados). As bibliotecas tiram as repetições.
- A Lei Federal nº 9.093/1995 permite até 4 feriados religiosos municipais, incluindo a Sexta-feira Santa. Se a sua cidade tiver mais que isso, confira se algum não é ponto facultativo.
- Feriados únicos (ex.: um centenário) entram com `desde` e `ate` no mesmo ano.

## Feriados estaduais

Cada UF tem um arquivo `data/estados/UF.json` (ex.: [`data/estados/SP.json`](data/estados/SP.json)), no mesmo formato dos municípios, trocando `ibge` e `municipio` por `uf` e `estado` (nome por extenso). Normalmente é a data magna do estado, definida em lei estadual. A fonte ideal é o site da Assembleia Legislativa (`.leg.br` ou `al.XX.gov.br`).

## Outras formas de ajudar

- **Melhorar uma fonte.** Feriados com `verificacao: "secundaria"` ou `"documento_oficial"` precisam de um link para o texto da lei. Trocar por `texto_da_lei` é uma ótima primeira contribuição.
- **Corrigir** algo errado ou revogado (abra uma issue *Corrigir feriado*).
- **Bibliotecas** em `packages/` (JavaScript e Python): testes, novas funções, novas linguagens.

## Rodando localmente (opcional)

Precisa só do Node 18+.

```bash
node scripts/validar.mjs     # valida os dados
node scripts/build.mjs       # gera dist/ e os dados das bibliotecas
cd packages/js && npm test   # testes da biblioteca JS
```

Para Python: `pip install pytest ./packages/python && pytest packages/python/tests`.

## Licença das contribuições

Ao contribuir com dados, você os dedica ao domínio público sob [CC0 1.0](LICENSE-DADOS). Código fica sob [MIT](LICENSE).

## Revisão

PRs de dados entram assim que a validação passa e a fonte é conferida. Veja a [política de revisão](docs/REVISAO.md). Escreva no PR só o que ajuda a conferir os dados.

## Conduta

Seja gentil e respeitoso. Veja o [Código de Conduta](CODE_OF_CONDUCT.md).
