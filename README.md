# Cartola Analytics V0.4
Laboratório independente, temporada 2026. Interface congelada na rodada 37; a automação atualiza somente o histórico das rodadas 1–36, não as escalações futuras.

## Publicação
Crie um repositório público vazio em https://github.com/new com nome cartola-analytics. No Windows, extraia este ZIP e abra o terminal na pasta. Execute:

```powershell
git init -b main
git add .
git commit -m "Cartola Analytics v0.4"
git remote add origin https://github.com/OSCodeBR/cartola-analytics.git
git push -u origin main
```
No GitHub, Settings > Pages > Deploy from a branch > main > / (root) > Save. Em Actions, selecione Coletar histórico Cartola 2026 > Run workflow. A rotina diária ocorre às 10:15 UTC (07:15 Brasília), sujeito a atrasos do GitHub. O Pages lê historico.json automaticamente; localmente use o importador da página ou python -m http.server 8000.

## Limitações
O endpoint histórico é documentado por projeto terceiro e não foi confirmado ao vivo. Respostas sem identificação explícita de rodada são rejeitadas para evitar duplicar pontuações atuais. A coleta não garante completude nem posições táticas detalhadas. Sem dados históricos, a interface mantém médias/projeções de referência e não oferece backtest válido. Verifique a auditoria na aba Actions. O arquivo CSV de modelo permite importar fonte alternativa, após validação. Não há integração automática com Cartola Brasil nesta versão. Não há garantia de que a API permita publicação/redistribuição dos dados: revise os termos antes de tornar o banco público.