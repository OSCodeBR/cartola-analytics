# Release Candidate V0.9.5f.5 — relatório de qualidade
Data: 28/11/2026. Escopo: revisão pré-Data Automation. Baseline verificada: commit 2bfe90b92acf3fb4be12bf22a69c64a2bb5aad09, execução [46110012474](https://github.com/OSCodeBR/cartola-analytics/actions/runs/46110012474), build/deploy aprovados.
## Evidência disponível
- 25 grupos Chromium; 6 grupos matemáticos isolados; 180 casos de comparação com força bruta; 10 testes Python offline. Nenhum erro JavaScript registrado.
- Medianas Node.js 22.23.5 em fixture sintética: backtest 10.800 linhas 23,79 ms; calibração 151,40 ms; Monte Carlo 10.000 cenários/11 atletas 5,59 ms. Não são SLA nem medições em hardware do usuário.
- 15 combinações de viewport/densidade aprovadas; 24 pares de tokens de cor, rótulos estáticos e atalho de teclado verificados; persistência após encerramento completo do Chromium e rollback de transação simulada.
- Inspeção das 13 capturas reais do artefato [15248817681](https://github.com/OSCodeBR/cartola-analytics/actions/runs/46110012474/artifacts/15248817681): portal, densidades, campinhos, Smart Team e laboratório desktop/mobile coerentes. Nomes de atletas pequenos no telefone; perfil permite leitura. Distribuição constante na fixture não demonstra a aparência de distribuições complexas; não é evidência estatística real. Data Hub aparece parcialmente; captura dedicada adicionada nesta RC.
- Relatório original [15248712663](https://github.com/OSCodeBR/cartola-analytics/actions/runs/46110012474/artifacts/15248712663), retenção de 7 dias; exportar para armazenamento autorizado se necessário.
## Critérios de liberação
| Critério | Evidência / status |
|---|---|
| Arquitetura modular | Aprovado na baseline: 18 JS, 3 CSS; 6 motores sem DOM |
| Equivalência e otimalidade controlada | Aprovado nos casos sintéticos |
| Erros JS | Nenhum nos testes baseline |
| Integridade, concorrência, recuperação | Aprovado localmente; não coordena dispositivos |
| Desempenho | Medido em dados sintéticos representativos |
| Acessibilidade e responsividade | Aprovado no escopo testado; sem conformidade WCAG integral |
| Fontes e permissões | Restrições documentadas e guardas presentes; autorização real não confirmada |
| Publicação | Baseline aprovada; RC exige nova execução verde |
| Dependências e pacote | Novo gate de auditoria e manifesto SHA-256; pendente de execução RC |
## Riscos remanescentes
| Risco | Tratamento |
|---|---|
| Dados/fontes sem autorização | Bloqueante para coleta e publicação automatizada de dados reais; manter guardas |
| Validade preditiva prospectiva e calibração | V0.9.7–V0.9.8; não confundir testes sintéticos com desempenho real |
| Mudança de temporada e regras | V0.9.9; reconfirmar regras oficiais |
| Armazenamento local apagável, sem serviço externo | Backup exportável; persistência permanente na V0.9.6 |
| Segurança/autenticidade | SHA-256 detecta corrupção, não assinatura; auditoria externa, proveniência autenticada e ameaça de código comprometido continuam pendentes |
| Cadeia de suprimentos | Playwright 1.56.1 é posterior às versões afetadas pelo advisory CVE-2025-59288; https://github.com/advisories/GHSA-7mvr-c777-76hp. Auditoria npm no CI; ações GitHub ainda referenciam tags principais e lock não é versionado; fixação por SHA e lock revisado são melhorias futuras. Não se declara ausência universal de vulnerabilidades. |
| Interface e dados | Nomes compactos; teste completo de leitores de tela e distribuições não constantes em telas adicionais ainda desejáveis |
| Estado e limites | Estado compartilhado, processamento síncrono, limites máximos não submetidos a stress real; otimizar conforme medição |
## Decisão
RC candidata a encerrar o sprint após o CI verde, relatório de auditoria npm e inspeção das novas evidências. Liberação de engenharia para construir Data Automation não é autorização de coleta, nem liberação de produção V1.0. Não executar coletores reais sem autorização expressa.
