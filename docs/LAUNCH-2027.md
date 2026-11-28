# Cartola Analytics 2027 — lançamento técnico V1.0.0
## Decisão de escopo
Versão principal técnica homologada e publicada no run 46112315939, commit 56d17691ea2bd4b3f40f375c3c05eb55da488f44. Manutenção posterior de dependências CI exige regressão própria. Não é lançamento de serviço oficial do Cartola FC, nem afirma que 2027 já começou ou que o regulamento foi confirmado. A referência inicial continua sendo o snapshot de 2026, claramente identificado. Sem autorização documentada, não ativar coleta nem redistribuição de dados. Não foram criados recursos AWS.
## Evidência de referência
Baseline V0.9.9: 906ccd861b6a1bff342a9efa3c881acc0c8097f7, [run 46111984294](https://github.com/OSCodeBR/cartola-analytics/actions/runs/46111984294), build/deploy aprovados. 30 grupos Chromium (contagem de linhas PASS no escopo do navegador), 180 comparações matemáticas do otimizador, 10 testes dos coletores, 10 verificações de transição, 8 verificações de calibração, 8 de validação temporal, pipeline offline. Benchmarks em fixture sintética: 19,39 ms backtest; 138,46 ms calibração; 6,07 ms Monte Carlo. Não são SLA ou desempenho real. [Relatório baseline](https://github.com/OSCodeBR/cartola-analytics/actions/runs/46111984294/artifacts/15249079927) e [capturas](https://github.com/OSCodeBR/cartola-analytics/actions/runs/46111984294/artifacts/15249274098), sujeitos a expiração. O novo commit exige homologação própria; não confundir baseline com aprovação V1.0.0.
## Checklist de entrada em operação
| Etapa | Evidência exigida | Status nesta entrega |
|---|---|---|
| Lançamento técnico | CI verde, publicação, manifesto SHA-256, versão consistente | Aprovado no run 46112315939 |
| Fontes | Permissão de coleta, uso, armazenamento e eventual distribuição; registro do titular e termos aplicáveis | Não verificado |
| Infraestrutura | Bucket versionado, IAM/OIDC, HTTPS/CORS permitido, teste de leitura/gravação, falha parcial, custo e recuperação | Adaptador implementado; teste real pendente |
| Regulamento 2027 | Documento oficial, data e revisão de todas as hipóteses de pontuação, posições, técnico, capitão, banco, elegibilidade e mercado | Não verificado |
| Bases | Histórico 2026 autorizado, mercado/calendário 2027 compatíveis, cobertura por atleta, identificação e proveniência | Não verificado |
| Previsão inicial | Teste R1 com dados reais autorizados, cobertura e estimativas de transição; não inventar vagas ou técnico | Pendente |
| Acompanhamento prospectivo | Protocolo congelado, arquivo pré-fechamento com timestamp independente, resultado oficial e auditoria de ausências, janela futura definida | Pendente |
| Validação de probabilidades | Brier/Log Loss e confiabilidade em várias rodadas de equipes registradas; não extrapolar eventos individuais | Pendente |
## Rotina de uso
1. Confirme versão e rodada em https://oscodebr.github.io/cartola-analytics/. Consulte o diagnóstico de prontidão; a ausência de alertas locais não libera operação oficial. O painel lista quatro bloqueadores externos fixos até futura revisão documentada de código.
2. Configure fonte autorizada conforme [Data Automation](DATA-AUTOMATION.md); se indisponível, utilize arquivos locais autorizados. Guarde backup integrado. Não exponha bucket privado nem publique dados brutos no repositório.
3. Para início de temporada, consulte [Season Transition](SEASON-TRANSITION.md). Prévia de onze atletas, sem técnico/reservas, pesos heurísticos. Não substitui Smart Team.
4. Com dados atuais suficientes e regras verificadas em revisão futura, use Smart Team, depois Monte Carlo, Smart Captain e Smart Reserve; não somar ganho condicional de luxo à PE. Preserve parâmetros e hashes.
5. Exporte previsão antes do fechamento e arquive com evidência independente de data. Após rodada, confira resultado oficial e registre divergências. Ver [Statistical Validation](STATISTICAL-VALIDATION.md) e [Probability Calibration](PROBABILITY-CALIBRATION.md).
6. Em falha, use [Operations](OPERATIONS.md). Não force-push; preserve o histórico e backups. Sem resultados ou dados válidos, não escale com base na aplicação.
## Limitações e backlog
A auditoria npm cobre dependências de teste conhecidas e não é auditoria externa; lockfile ainda gerado no CI e actions por tags. WCAG integral e stress máximo ainda não realizados. Hash não autentica origem. Diagnóstico local não detecta validade oficial, autorização, mercado aberto ou execução de jobs remotos. Modelo retrospectivo não garante resultado real. Regras futuras, armazenamento autorizado, fontes e validação prospectiva exigem trabalho adicional. O lançamento técnico não autoriza nem confirma a operação competitiva em 2027.
