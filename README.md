# Cartola Analytics V0.9.0d — sincronização e recuperação
Laboratório independente de análise fantasy. Site: https://oscodebr.github.io/cartola-analytics/
A interface é um snapshot da rodada 37 de 2026; não é um serviço de dados em tempo real.

## Uso
1. Abra o site. Importe os arquivos JSON de histórico e mercado que você tem autorização para utilizar. As bases ficam no IndexedDB do navegador.
2. Escolha o modo de pontuação, clique nos jogadores para ver comparações e use a auditoria de IDs para identificar pendências.
3. No Smart Team Builder, informe orçamento, formação e disponibilidade. O otimizador maximiza a soma das médias históricas, com técnico estimado pela média oficial e capitão 1,5x. Não considera banco, risco ou ajustes táticos.
4. Para sincronização automática, configure URLs HTTPS de JSON de fonte autorizada, com CORS. Não inclua credenciais. O site consulta ao abrir, manualmente ou a cada 15 minutos enquanto visível (verificação a cada minuto e retorno à aba/conexão quando vencido o intervalo). Exibe último sucesso por fonte, falhas e alerta para mercado com mais de 24 horas. Guarda a versão anterior local de cada base em IndexedDB; recuperar desativa a sincronização. Não há fonte pré-configurada nem armazenamento permanente em servidor. Para uso permanente, mantenha backup externo autorizado.

## Publicação e testes
GitHub Pages usa .github/workflows/static.yml. O deploy exige testes de regressão Node, compilação Python e homologação Playwright em Chromium; publica apenas index.html.
Teste local: node tests/smoke.cjs. Usa dados sintéticos, DOM simulado, sete formações, identificação, projeção, duplicidades, backtest, orçamento. Complementado pelo teste de navegador: npm install --no-save --no-package-lock playwright@1.56.1; npx playwright install chromium; node tests/browser.cjs. Testa UI, IndexedDB após recarga e nova aba, importações inválidas, ranking, backtest, sete formações, orçamento e fontes simuladas com respostas HTTP 503, snapshot antigo e rodada divergente. A rede externa é interceptada; nenhuma API real é consultada. Em falha, o CI tenta guardar screenshot como artefato qa-browser-failure.
Teste dos coletores: python -m py_compile coletar.py mercado.py (não acessa rede).

## Coleta e direitos de uso
Os termos oficiais do Cartola restringem acesso automatizado e extração/redistribuição: https://ajuda.globo/cartola/termos-e-politicas/faq/termo-de-uso.ghtml
Os workflows coletar.yml e mercado.yml agora exigem variável CARTOLA_DATA_AUTHORIZED igual a true, somente após autorização expressa da fonte. Não habilite para contornar restrições. Resultados anteriores eram artefatos com retenção de sete dias; não são armazenamento definitivo nem alimentam Pages diretamente. Mantenha backup autorizado separado, não publique dados brutos no repositório público.

## Estado e pendências
- Rodada, confrontos e escalações hardcoded; próximos jogos exigem feed de calendário/escalações autorizado e configuração de temporada.
- Histórico 1–36: 10.695 registros, 721 IDs, 865 zeros com scout vazio (participação desconhecida), cobertura de 36 rodadas não certifica completude. Mercado 37: 783 atletas; 625 IDs comuns. Auditoria local das regras de vínculo: 189/220 identificados, 137/154 válidos com >=5 registros.
- Backtest descritivo por ID usa apenas rodadas anteriores; a avaliação anterior por nome não valida os novos vínculos. Recalibrar com holdout temporal e minutos/titularidade.
- Histórico genérico por categoria; não há duelos individuais observados, xG/xA ou posições táticas históricas.
- Não há banco SQLite integrado à aplicação publicada; IndexedDB é o banco operacional local.
- V0.9.0c: homologação Chromium e publicação aprovadas no run 46099030947. V0.9.0d: novos testes de sincronização e backup ainda precisam ser aprovados no CI. Falta fonte real autorizada, armazenamento permanente externo, persistência após reinício completo do navegador e rodada dinâmica. Fotos, escudos, reservas, risco, valorização e integração de fontes complementares estão pendentes.
