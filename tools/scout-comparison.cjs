// Offline comparison of privately supplied data. Output contains counts only.
const fs = require('node:fs');
const {auditStriker} = require('./source-benchmark.cjs');
const plan = require('../research/benchmark-round27.json');

function indexUnique(rows, keyOf) {
  const index = new Map();
  for (const row of rows) {
    const key = keyOf(row);
    if (!key || index.has(key)) throw Error('Identificação ausente ou duplicada');
    index.set(key, row);
  }
  return index;
}

function id(value) {
  if (typeof value === 'string' && value.trim()) return value;
  if (Number.isSafeInteger(value) && value >= 0) return String(value);
  throw Error('ID inválido');
}

function compareScouts(games, history, mappings) {
  const coverage = auditStriker(games);
  if (!Array.isArray(history) || !Array.isArray(mappings) || mappings.length !== games.length)
    throw Error('Forneça o histórico e um mapeamento por partida');
  const byGame = indexUnique(mappings, row => row.key);
  const clubs = new Map();
  const matchedGames = [];
  for (const game of games) {
    const mapping = byGame.get(game.key);
    if (!mapping || !Array.isArray(mapping.links)) throw Error('Mapeamento de partida ausente');
    for (const club of [mapping.home, mapping.away]) {
      if (typeof club !== 'string' || !club.trim() || clubs.has(club)) throw Error('Sigla ausente ou repetida');
      clubs.set(club, mapping);
    }
    matchedGames.push({game, mapping, official: []});
  }
  const byKey = new Map(matchedGames.map(entry => [entry.game.key, entry]));
  const scoped = history.filter(r => (r.temporada ?? 2026) === plan.season && r.rodada === plan.round);
  indexUnique(scoped, row => id(row.atleta_id));
  for (const row of scoped) {
    const mapping = clubs.get(row.clube);
    if (!mapping) throw Error('Clube oficial fora do mapeamento');
    const home = row.clube === mapping.home;
    if (row.adversario !== (home ? mapping.away : mapping.home) || row.mando !== (home ? 'casa' : 'fora'))
      throw Error('Partida oficial incompatível');
    byKey.get(mapping.key).official.push(row);
  }
  const fields = {G:'goals', CA:'yellow_cards'};
  const counts = Object.fromEntries(Object.keys(fields).map(k => [k, {
    compared:0, equal:0, different:0, positivePairs:0, equalPositive:0, missing:0, invalid:0
  }]));
  let matched = 0;
  for (const {game, mapping, official} of matchedGames) {
    const eligible = game.response.players.filter(p => p.starter === true || Number.isInteger(p.minute_on) && p.minute_on >= 0);
    const provider = indexUnique(eligible, p => id(p.player_id));
    const reference = indexUnique(official, p => id(p.atleta_id));
    indexUnique(mapping.links, link => id(link.provider));
    indexUnique(mapping.links, link => id(link.cartola));
    for (const link of mapping.links) {
      const p = provider.get(id(link.provider)), r = reference.get(id(link.cartola));
      if (!p || !r || p.team_id !== (r.clube === mapping.home ? game.providerHomeId : game.providerAwayId))
        throw Error('Vínculo de atleta incompatível com presença ou clube');
      matched++;
      for (const [key, field] of Object.entries(fields)) {
        const a = p[field], b = r.scouts?.[key], c = counts[key];
        if ([a,b].some(v => v != null && (!Number.isSafeInteger(v) || v < 0))) { c.invalid++; continue; }
        if (a == null || b == null) { c.missing++; continue; }
        c.compared++;
        if (a === b) c.equal++; else c.different++;
        if (a > 0 || b > 0) {
          c.positivePairs++;
          if (a === b) c.equalPositive++;
        }
      }
    }
  }
  return {season:plan.season, round:plan.round, games:coverage.games, scoreAgreements:coverage.scoreAgreements,
    officialRows:scoped.length, eligibleProviderRows:coverage.eligiblePlayerMatches, matched,
    unmatchedOfficial:scoped.length-matched, unmatchedProvider:coverage.eligiblePlayerMatches-matched, fields:counts};
}

module.exports = {compareScouts};
if (require.main === module) {
  try {
    const paths = process.argv.slice(2);
    if (paths.length !== 3) throw Error();
    const inputs = paths.map(path => {
      if (fs.statSync(path).size > 32*1024*1024) throw Error();
      return JSON.parse(fs.readFileSync(path, 'utf8'));
    });
    console.log(JSON.stringify(compareScouts(...inputs), null, 2));
  } catch {
    console.error('Falha na comparação. Confira os três arquivos locais, os vínculos e o formato documentado.');
    process.exitCode = 1;
  }
}
