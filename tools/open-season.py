"""Build a static, automatically refreshed 2026 football dataset and the round page."""
import datetime as dt
import html
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import sqlite3
import sys
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
OF = 'https://raw.githubusercontent.com/openfootball/football.json/master/2026/br.1.json'
WIKI = 'https://en.wikipedia.org/wiki/2026_Campeonato_Brasileiro_S%C3%A9rie_A'
PREVIOUS = 'https://oscodebr.github.io/cartola-analytics/rodada/base.json'
CLUBS = dict(zip(
    'Botafogo FR|CA Mineiro|CA Paranaense|CR Flamengo|CR Vasco da Gama|Chapecoense AF|Clube do Remo|Coritiba FBC|Cruzeiro EC|EC Bahia|EC Vitória|Fluminense FC|Grêmio FBPA|Mirassol FC|RB Bragantino|SC Corinthians Paulista|SC Internacional|SE Palmeiras|Santos FC|São Paulo FC'.split('|'),
    'BOT CAM CAP FLA VAS CHA REM CFC CRU BAH VIT FLU GRE MIR RBB COR INT PAL SAN SAO'.split(), strict=True))
PAIRS = {a+'-'+b for a in CLUBS.values() for b in CLUBS.values() if a != b}

def fetch(url):
    req = Request(url, headers={'User-Agent':'CartolaAnalytics/1.0 (https://github.com/OSCodeBR/cartola-analytics)'})
    with urlopen(req, timeout=25) as response:
        data = response.read(6_000_001)
    if len(data)>6_000_000:
        raise ValueError('Resposta grande demais')
    return data.decode('utf-8')

def fixtures(raw):
    result = {}
    for m in json.loads(raw)['matches']:
        key = CLUBS[m['team1']]+'-'+CLUBS[m['team2']]
        score = m.get('score')
        if isinstance(score,dict): score = score.get('ft')
        if score is not None and (len(score)!=2 or any(type(i)!=int or i<0 for i in score)):
            raise ValueError('Placar inválido')
        rd = int(re.fullmatch(r'Matchday (\d+)',m['round'])[1])
        if key in result or not 1<=rd<=38: raise ValueError('Partida inválida')
        result[key] = {'round':rd,'date':dt.date.fromisoformat(m['date']).isoformat(),'score':score}
    if result.keys()!=PAIRS: raise ValueError('Calendário incompleto')
    return result

class WikiResults(HTMLParser):
    def __init__(self):
        super().__init__()
        self.scores = {}

    def handle_starttag(self, tag, attrs):
        meta = dict(attrs).get('data-mw','')
        if tag not in ('table','div') or 'match_' not in meta or 'Sports results' not in meta: return
        aliases = {'CTB':'CFC','SPA':'SAO'}
        for part in json.loads(meta).get('parts',[]):
            if not isinstance(part,dict): continue
            for param in part.get('template',{}).get('params',{}).values():
                match = re.fullmatch(r'match_([A-Z]{3})_([A-Z]{3})=(.*)',param.get('wt','').strip())
                if not match: continue
                home,away,value = match.groups()
                key = aliases.get(home,home)+'-'+aliases.get(away,away)
                if key in self.scores: raise ValueError('Partida repetida')
                if value.startswith('[[') and value.endswith(']]'): value=value[2:-2].split('|')[-1]
                score = re.fullmatch(r'(\d+)\s*[–−-]\s*(\d+)',value)
                if value and not score: raise ValueError('Resultado desconhecido')
                self.scores[key] = list(map(int,score.groups())) if score else None

def wiki(raw):
    parser=WikiResults()
    parser.feed(raw)
    if parser.scores.keys()!=PAIRS: raise ValueError('Matriz incompleta')
    return parser.scores

def build(previous, loader=fetch):
    now=dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds')
    base={'season':2026,'sources':{}}
    for key,url,parse in [('openfootball',OF,fixtures),('wikipedia',WIKI,wiki)]:
        old=previous.get('sources',{}).get(key)
        try:
            records=parse(loader(url))
            def has_score(value):
                return (value['score'] if key=='openfootball' else value) is not None
            if old and any(has_score(v) and not has_score(records[k]) for k,v in old['records'].items()):
                raise ValueError('Perda de resultados')
            base['sources'][key]={'url':url,'checked':now,'state':'consultada','records':records}
        except Exception as exc:
            if not old or old['records'].keys()!=PAIRS: raise
            print(f'{key}: base anterior preservada ({type(exc).__name__})',file=sys.stderr)
            base['sources'][key]={**old,'state':'consulta falhou; última base preservada'}
    return base

def select_team(base):
    # Offensive matchup adjustment in strategy points, bounded per player.
    games = base['sources']['openfootball']['records']
    wiki_scores = base['sources']['wikipedia']['records']
    rates = {}
    opponents = {}
    for pair, game in games.items():
        home, away = pair.split('-')
        if game['round'] == 37:
            opponents[home] = (away, True)
            opponents[away] = (home, False)
        a, b = game['score'], wiki_scores[pair]
        if game['round'] >= 37 or (a is not None and b is not None and a != b):
            continue
        score = b if b is not None else a
        if score is None: continue
        for club, venue, gf, ga in [(home,True,*score),(away,False,*score[::-1])]:
            stats = rates.setdefault((club,venue),[0,0,0])
            stats[0] += 1
            stats[1] += gf
            stats[2] += ga
    def utility(option):
        result = option['utility']
        for player in option['team']:
            if player['pos'] not in ('MEI','ATA'): continue
            club = player['club']
            rival, home = opponents[club]
            n, goals, _ = rates.get((club,home),(0,0,0))
            m, _, conceded = rates.get((rival,not home),(0,0,0))
            if min(n,m) < 5: continue
            adjustment = max(-0.5,min(0.5,((goals/n+conceded/m)/2-1.3)*0.35))
            result += adjustment * (1.5 if option['cap']==player['id'] else 1)
        return result
    options=json.loads((ROOT/'rodada/opcoes-r37.json').read_text())
    return max(options,key=utility)

def save(base,out):
    out.mkdir(parents=True,exist_ok=True)
    (out/'base.json').write_text(json.dumps(base,ensure_ascii=False,separators=(',',':')))
    db=sqlite3.connect(out/'serie-a.sqlite')
    with db:
        db.execute('DROP TABLE IF EXISTS partidas')
        db.execute('CREATE TABLE partidas(mandante TEXT,visitante TEXT,rodada INTEGER,data_openfootball TEXT,open_casa INTEGER,open_fora INTEGER,wiki_casa INTEGER,wiki_fora INTEGER,PRIMARY KEY(mandante,visitante))')
        db.execute('DROP TABLE IF EXISTS fontes')
        db.execute('CREATE TABLE fontes(nome TEXT PRIMARY KEY,url TEXT,ultima_consulta_ok TEXT,estado TEXT)')
        for k,v in base['sources'].items(): db.execute('INSERT INTO fontes VALUES(?,?,?,?)',(k,v['url'],v['checked'],v['state']))
        for key,m in base['sources']['openfootball']['records'].items():
            w=base['sources']['wikipedia']['records'][key]
            db.execute('INSERT INTO partidas VALUES(?,?,?,?,?,?,?,?)',(*key.split('-'),m['round'],m['date'],*(m['score'] or [None,None]),*(w or [None,None])))
    counts=db.execute('SELECT count(*),count(open_casa),count(wiki_casa),sum(open_casa IS NOT NULL OR wiki_casa IS NOT NULL),sum(open_casa IS NOT NULL AND wiki_casa IS NOT NULL AND (open_casa!=wiki_casa OR open_fora!=wiki_fora)) FROM partidas').fetchone()
    db.close()
    template=(ROOT/'rodada/template.html').read_text()
    report=f'{counts[0]} partidas · {counts[3]} com placar em pelo menos uma fonte · {counts[4]} placares conflitantes.'
    detail=''.join(f'<li>{html.escape(k)}: {n} placares · {html.escape(v["state"])} · {html.escape(v["checked"])}</li>' for (k,v),n in zip(base['sources'].items(),counts[1:3]))
    team=select_team(base)
    def money(value): return f'{value:.2f}'.replace('.',',')
    captain=next(p['name'] for p in team['team'] if p['id']==team['cap'])
    summary=f"<p>{team['form']} · C$ {money(team['cost'])} · Capitão: {html.escape(captain)}</p>"
    rows=''.join('<tr>'+''.join('<td>'+html.escape(v)+'</td>' for v in
        [p['pos'],p['name']+(' · Capitão' if p['id']==team['cap'] else ''),p['club'],money(p['price'])])+'</tr>' for p in team['team'])
    template=template.replace('<!--SQUAD-->',summary).replace('<!--PLAYERS-->',rows)
    (out/'index.html').write_text(template.replace('<!--BASE-->',f'<p>{report}</p><ul>{detail}</ul>'))
    print(report)

if __name__=='__main__':
    destination=Path(sys.argv[1])
    seed=ROOT/'rodada/base-inicial.json'
    previous=json.loads(seed.read_text()) if seed.exists() else {}
    try:
        live=json.loads(fetch(PREVIOUS))
        if live['season']==2026 and all(live['sources'][k]['records'].keys()==PAIRS for k in ['openfootball','wikipedia']):
            previous=live
    except Exception: pass
    save(build(previous),destination)
