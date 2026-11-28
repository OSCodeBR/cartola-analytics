# V1.1.2 — piloto StrikerAPI (pré-benchmark)
1. Confira os [termos](https://strikerapi.com/docs/timing-and-rights), direitos aplicáveis e saldo (mínimo 52 créditos livres). O fornecedor permite análise e valores derivados, mas não redistribuição de dados brutos. O repositório é público; o workflow gera apenas agregados de cobertura. Caso o uso ou a divulgação agregada não sejam permitidos, não execute; faça teste local privado se permitido.
2. Crie um repository secret STRIKER_API_KEY em https://github.com/OSCodeBR/cartola-analytics/settings/secrets/actions. Nunca cole a chave em chats, código, variáveis públicas ou logs.
3. Abra https://github.com/OSCodeBR/cartola-analytics/actions/workflows/striker-benchmark.yml, escolha Run workflow, main, marque a confirmação e execute. Não há agendamento. Aguarde os testes offline e a homologação do commit antes de usar a chave.
4. A listagem usa 2 créditos; se todos os dez confrontos forem encontrados com data local e aliases explícitos, consulta dez get_game (5 cada). Máximo estimado 52 créditos por tentativa, sem retry, espaçamento de 6,5 segundos. Reexecutar pode consumir novos créditos. Paginação ou associação incompleta interrompe antes das consultas individuais. Não faça recarga automática nem contrate plano.
5. Compartilhe apenas o link do run. O relatório contém contagens, cobertura por scout, concordância de placar e chaves do plano aberto; nenhuma resposta bruta, jogador ou odds é exportado. As respostas ficam em memória durante o job. O script local também funciona com as variáveis de ambiente STRIKER_API_KEY e STRIKER_BENCHMARK_CONFIRMED=true; não coloque chave no histórico do terminal.
6. Avaliar as métricas; cobertura não comprova equivalência dos scouts. Nenhum dado é incorporado aos motores. Se nomes não corresponderem, revisar aliases com informações autorizadas; não usar correspondência aproximada automática.

### Evidência da R27 e próxima comparação

[Execução 46114020560](https://github.com/OSCodeBR/cartola-analytics/actions/runs/46114020560): 11 chamadas, 10/10 placares concordantes e 317 registros elegíveis. Nove dos onze campos avaliados tiveram 317 valores válidos. Defesas tiveram 20/317 e impedimentos 297/317. A cobertura de defesas por goleiro permanece pendente. O job descartou as respostas individuais. Repetir o workflow existente produziria apenas agregados novamente.

O comparador offline inicia a análise de equivalência de gols e cartões amarelos. Com arquivos privados autorizados fora do repositório, execute:

```sh
node tools/scout-comparison.cjs jogos-privados.json historico-cartola.json vinculos-revisados.json
```

O primeiro arquivo usa os dez jogos no formato de entrada de tools/source-benchmark.cjs. O segundo é o histórico no formato do coletor; só entram registros de 2026/R27. O terceiro é uma lista com uma entrada por jogo, por exemplo `{"key":"r27-01","home":"CFC","away":"CAP","links":[{"provider":"id-fornecedor","cartola":"id-cartola"}]}`. Revise os IDs e os clubes de cada vínculo; forneça links vazios quando nenhum par estiver confirmado. A comparação contabiliza linhas oficiais presentes no arquivo e jogadores elegíveis da fonte. Ausência de linha oficial não certifica que o atleta deixou de atuar.

A saída contém somente contagens. Para cada scout, a concordância entre pares comparáveis é equal/compared e, entre pares com pelo menos um evento, equalPositive/positivePairs. Denominador zero significa resultado indisponível. Campos omitidos ou nulos entram como ausentes mesmo no histórico esparso; somente zero explícito é comparável. Examine a cobertura, os não vinculados e os ausentes antes de interpretar qualquer percentual. O teste sintético não estabelece equivalência real nem libera pontuação automática.
