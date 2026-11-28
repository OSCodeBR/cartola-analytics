# Operação e rollback
## Uso seguro
1. Abra https://oscodebr.github.io/cartola-analytics/; confira versão, temporada e rodada. No Portal > Prontidão operacional, consulte as verificações locais e requisitos externos. Não confunda diagnóstico local com operação oficial.
2. Importe apenas JSON autorizado, em Central de Dados/Calendário. Confira integridade, cobertura e compatibilidade do mercado. Sem dados não há recomendação válida.
3. Exporte o backup verificado JSON antes de importar novas bases. Guarde fora do navegador em local autorizado. Não envie dados brutos ao repositório público.
4. Para fontes autorizadas, configure HTTPS/CORS sem credenciais; confira a integridade e os alertas. Fonte incompleta ou rodada incompatível cancela o lote configurado. Em outra aba, recarregue antes de gravar.
5. Para falha de integridade, desative sincronização, recupere conjunto anterior ou importe backup verificado. A recuperação substitui o conjunto e desativa feeds. Limpeza só com backup exportado ou se aceitar perda dos dados.
## Rollback de código
Baseline imediatamente anterior à V1.0.0: V0.9.9, 906ccd861b6a1bff342a9efa3c881acc0c8097f7; [run aprovado](https://github.com/OSCodeBR/cartola-analytics/actions/runs/46111984294). O schema IndexedDB permanece compatível; exporte backup antes do rollback.
- Identifique o commit problemático e preserve o backup local primeiro. Rollback de código não restaura dados nem arquivos exportados.
- Em checkout atualizado de main, use git revert do commit específico ou sequência de commits (do mais novo para o mais antigo); revise diff e testes, crie PR ou push conforme regras do repositório. Nunca force-push ou reset destrutivo de main.
- Aguarde a execução completa de static.yml e confirme build/deploy, artefato, versão visível, ausência de erros e funcionamento dos dados. Se houver incompatibilidade de esquema, não execute versões antigas sobre bases novas sem exportar e revisar compatibilidade.
- RC e baseline V0.9.5f.4 usam o mesmo esquema de envelopes/IndexedDB; versões anteriores à V0.9.5f.3 não oferecem as mesmas proteções e não são rollback recomendado.
## Teste local
Node 22, Python 3 e Chromium do Playwright. npm install --package-lock-only --ignore-scripts --no-audit; npm audit --audit-level=high; npm ci --ignore-scripts --no-audit; npx playwright install chromium. npm test; python3 -m unittest discover -s tests -p 'test_collectors.py' -v; npm run browser. Simule pacote com mkdir -p _site; cp index.html _site/; cp -r assets _site/; node tests/release.cjs. Execute em checkout limpo. Nenhum teste exige API Cartola.
## Limites
Não há backend permanente, automação real autorizada ou validação prospectiva. O hash não autentica a origem. Backups integrados não incluem configuração de feeds. Não publique dados brutos nem habilite CARTOLA_DATA_AUTHORIZED sem autorização expressa.

### Coleta de encerramento e abertura

Na coleta legada de 2026, confira o resumo da execução e a auditoria por rodada. Se alguma rodada esperada falhar ou voltar sem registros verificáveis, a execução termina com erro e preserva os arquivos para diagnóstico. Na R38, o coletor inclui a R37 e só incorpora a própria R38 quando a resposta de pontuação da rodada traz `finalizada: true`.

Na abertura de uma temporada sem histórico anterior, importe o calendário da R1 antes do histórico vazio (`[]`) ou sincronize os três arquivos em um lote gerenciado. As projeções continuam condicionadas à amostra de cada motor. Uma importação manual após a sincronização retira a confirmação do lote ativo até que as três bases voltem a pertencer à mesma versão gerenciada.
