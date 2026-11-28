# Cartola Analytics V0.9.1 — estratégias de escalação
Laboratório independente de análise fantasy. Site: https://oscodebr.github.io/cartola-analytics/
A interface inicia com o snapshot da rodada 37 de 2026 e aceita calendários multitemporada autorizados. Não é um serviço de dados em tempo real sem fonte configurada.

## Uso
1. Abra o site. Importe os arquivos JSON de calendário, histórico e mercado que você tem autorização para utilizar. As bases ficam no IndexedDB do navegador.
2. Escolha o modo de pontuação, clique nos jogadores para ver comparações e use a auditoria de IDs para identificar pendências.
3. No Smart Team Builder, informe orçamento, formação e disponibilidade. O otimizador maximiza o objetivo aditivo da estratégia selecionada, baseado nas previsões do modelo operacional (média histórica por padrão), com técnico estimado pela média oficial e capitão 1,5x. Inclui indicadores descritivos individuais de risco; não considera banco nem correlação entre jogadores.
4. Para sincronização automática, configure URLs HTTPS de JSON de fonte autorizada, com CORS. Não inclua credenciais. O site consulta ao abrir, manualmente ou a cada 15 minutos enquanto visível (verificação a cada minuto e retorno à aba/conexão quando vencido o intervalo). Exibe último sucesso por fonte, falhas e alerta para mercado com mais de 24 horas. Guarda a versão anterior local de cada base em IndexedDB; recuperar desativa a sincronização. Não há fonte pré-configurada nem armazenamento permanente em servidor. Para uso permanente, mantenha backup externo autorizado.

## Contrato de dados e rodadas
- Calendário: objeto JSON com atual: {temporada: 2027, rodada: 7} e rodadas: array de objetos {temporada, rodada, coletado_em, jogos}. Cada jogo possui a (sigla mandante), b (sigla visitante), v (0/1, validade para Cartola), x e y (arrays de 11 nomes em ordem 4-3-3: GOL, LD, Z D, Z E, LE, VOL, MC, MEI, PD, CA, PE). São permitidos 1–10 jogos por rodada e cada clube só pode aparecer uma vez. A rodada atual deve existir no calendário.
- O calendário da fonte deve ser cumulativo, sem remover rodadas já recebidas ou retroceder a rodada atual. A referência embutida de 2026 permanece disponível se não estiver no calendário.
- Histórico: registros com temporada (inteiro; omitido significa 2026 para compatibilidade), rodada 1–38, atleta_id, clube, jogador, posicao, adversario, mando, pontos, scouts. A sincronização exige que não haja redução de contagem por temporada/rodada. O modelo usa apenas registros da temporada selecionada estritamente anteriores à rodada escolhida.
- Mercado: formato já aceito, acrescido de temporada (omitido significa 2026). Somente o snapshot operacional mais recente é mantido, além de um backup. A temporada e a rodada devem coincidir com o calendário selecionado para preço/status/otimização. Não existe arquivo completo de snapshots antigos.
- Seleção manual permite navegar pelas rodadas cadastradas; o botão Seguir rodada atual da fonte volta ao modo automático. Ao recarregar, o sistema segue a rodada atual do calendário restaurado. A referência externa inicial só se aplica ao snapshot embutido; nas demais rodadas usa-se o histórico disponível.
- O coletor legado continua limitado a 2026. Não configure URLs sem autorização nem invente escalações para completar a estrutura.

## Inteligência tática (V0.9.0f)
- Painel Tactical Intelligence: ranking de jogadores dos jogos válidos, filtrável por categoria Cartola e ordenável por ajuste, indicador ou vulnerabilidade.
- Perfil por ID: média, últimos cinco registros, casa/fora, frequência de pontuação negativa, zeros com scouts vazios. A participação efetiva nem sempre é identificável.
- Vulnerabilidade: média de pontos registrados por jogadores da mesma categoria e mando contra o rival, menos média da liga na mesma categoria/mando excluindo o rival. Exige 10 registros em 3 partidas do rival e 30 registros em 5 partidas da referência.
- Indicador tático = média individual + 0,35 × (média últimos cinco − média individual) + 0,35 × vulnerabilidade + 0,15 × (média individual no mando − média individual). Requer 5 registros do atleta e amostra suficiente do rival; ajuste de mando é zero quando faltam 3 registros no mando. Pesos heurísticos, ainda não calibrados.
- Scouts do atleta, dos adversários posicionais projetados e scouts registrados contra o rival por categoria/mando; valores por registro, não por 90 minutos. Ausência de chave em toda a amostra é exibida como indisponível; quando observada na amostra, omissão em um registro é tratada como zero. Scout cedido positivo não implica sempre vantagem.
- Não há eventos reais de duelos individuais, coordenadas, dados por corredor ou xG/xA. A inteligência tática participa da comparação de modelos da V0.9.0g; o Smart Team só adota alternativa que passe pela regra de promoção.

## Inteligência preditiva (V0.9.0g)
- M01 média histórica por ID; M02 média dos últimos cinco registros; M03 média ponderada por recência (pesos 1 a n); M04 indicador tático com retorno à média quando falta amostra adversária; M05 Ridge com sete variáveis (média, últimos cinco, ponderada, desvios de mando e rival e indicadores de disponibilidade), padronização calculada no treino, intercepto não penalizado e penalização fixa 10; M06 média aritmética de M01–M05.
- Todos os modelos são avaliados nas mesmas observações (mínimo de cinco registros anteriores por ID). Os atributos de cada rodada usam exclusivamente rodadas anteriores da temporada escolhida. Ajuste Ridge em 1–24; seleção por MAE em 25–30; verificação em 31–36. Exigência de 100 observações em cada janela, oito rodadas elegíveis no treino e seis em cada janela de avaliação. Empate preserva o baseline quando este é o melhor.
- A alternativa selecionada precisa reduzir o MAE da validação em pelo menos 1% e apresentar MAE estritamente menor na verificação para ser promovida. Sem cobertura ou ganho, M01 permanece operacional. O período de verificação de 2026 já foi explorado e também é usado na regra de promoção: não é teste independente. Não há alegação de ganho prospectivo.
- MAE, RMSE e viés (previsto menos observado); Spearman com postos médios nos empates e Top 10 (interseção dos dez melhores previstos e observados, desempate por ID), calculados por rodada e agregados sem ponderação. Spearman indefinido e rodadas com menos de dez atletas são omitidos nas respectivas métricas. Cobertura informa observações elegíveis sobre registros, não participação confirmada.
- Calibração executada automaticamente no navegador ao alterar a base ou a rodada. Modelo Ridge permanece ajustado ao conjunto de treino; não usa a verificação para reajustar parâmetros. A cada rodada, atributos são atualizados com o histórico anterior. O modo "Modelo selecionado por validação" usa a mesma regra do Smart Team. Técnicos continuam com média oficial do mercado como aproximação.
- No início de uma nova temporada, sem as janelas completas, usa-se M01 com histórico da própria temporada. Transferência de modelo entre temporadas e validação prospectiva ainda pendentes.

## Estratégias de escalação (V0.9.1)
- Equilibrado (padrão): PE − 0,15 × desvio-padrão − 0,50 × frequência negativa.
- Conservador: PE − 0,45 × desvio-padrão − 1,50 × frequência negativa.
- Agressivo: PE + 0,50 × max(0, P80 histórico − média histórica).
- Custo-benefício: PE − 0,15 ponto por cartoleta gasta. Não estima valorização.
- Desvio-padrão populacional e P80 interpolado linearmente; frequência negativa em fração de 0 a 1. Somente registros anteriores da temporada, por ID. Técnico usa PE sem ajuste de risco por falta de histórico comparável. Multiplicador de capitão 1,5 incide na utilidade de pontuação/risco, não no custo.
- Programação dinâmica preserva orçamento, quotas da formação, IDs únicos e um capitão não técnico. Objetivo estratégico é distinto da soma de PE exibida, que inclui o multiplicador do capitão. Comparação simultânea mostra PE, custo, saldo, dispersão individual média, frequência negativa individual média, potencial superior médio e trocas em relação ao equilibrado. Não confundir médias individuais com distribuição de pontos do time; não modela correlação nem participação confirmada. Pesos escolhidos heuristicamente e ainda não calibrados.
- Testes sintéticos cobrem as 28 combinações de formação/estratégia e escolhas contrastantes, orçamento e separação PE/objetivo.

## Publicação e testes
GitHub Pages usa .github/workflows/static.yml. O deploy exige testes de regressão Node, compilação Python e homologação Playwright em Chromium; publica apenas index.html.
Teste local: node tests/smoke.cjs. Usa dados sintéticos, DOM simulado, sete formações, identificação, projeção, duplicidades, backtest, orçamento. Complementado pelo teste de navegador: npm install --no-save --no-package-lock playwright@1.56.1; npx playwright install chromium; node tests/browser.cjs. Testa UI, IndexedDB após recarga e nova aba, importações inválidas, ranking, backtest, sete formações, orçamento e fontes simuladas com respostas HTTP 503, snapshot antigo e rodada divergente. A rede externa é interceptada; nenhuma API real é consultada. Em falha, o CI tenta guardar screenshot como artefato qa-browser-failure.
Teste dos coletores: python -m py_compile coletar.py mercado.py (não acessa rede).

## Coleta e direitos de uso
Os termos oficiais do Cartola restringem acesso automatizado e extração/redistribuição: https://ajuda.globo/cartola/termos-e-politicas/faq/termo-de-uso.ghtml
Os workflows coletar.yml e mercado.yml agora exigem variável CARTOLA_DATA_AUTHORIZED igual a true, somente após autorização expressa da fonte. Não habilite para contornar restrições. Resultados anteriores eram artefatos com retenção de sete dias; não são armazenamento definitivo nem alimentam Pages diretamente. Mantenha backup autorizado separado, não publique dados brutos no repositório público.

## Estado e pendências
- Motor de calendário e seleção implementado. Próximas rodadas exigem dados autorizados; sem eles, apenas o snapshot inicial está disponível.
- Histórico 1–36: 10.695 registros, 721 IDs, 865 zeros com scout vazio (participação desconhecida), cobertura de 36 rodadas não certifica completude. Mercado 37: 783 atletas; 625 IDs comuns. Auditoria local das regras de vínculo: 189/220 identificados, 137/154 válidos com >=5 registros.
- Backtest descritivo por ID usa apenas rodadas anteriores; a avaliação anterior por nome não valida os novos vínculos. Recalibrar com holdout temporal e minutos/titularidade.
- Histórico genérico por categoria; não há duelos individuais observados, xG/xA ou posições táticas históricas.
- Não há banco SQLite integrado à aplicação publicada; IndexedDB é o banco operacional local.
- V0.9.0c: homologação Chromium e publicação aprovadas no run 46099030947. V0.9.0d: homologação e publicação aprovadas no run 46099316664. V0.9.0e: homologação e publicação aprovadas no run 46099638001. V0.9.0f: homologação e publicação aprovadas no run 46100007068. V0.9.0g: homologação e publicação aprovadas no run 46101370233 (artefato exclusivo por execução/tentativa). V0.9.1: regressão aprovada com dados sintéticos; nova homologação Chromium e avaliação com histórico real pendentes. Falta fonte real autorizada, armazenamento permanente externo, persistência após reinício completo do navegador e calendário oficial automatizado. Fotos, escudos, reservas, risco, valorização e integração de fontes complementares estão pendentes.
