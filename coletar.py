"""Coleta conservadora de scouts 2026; não publica dados brutos."""
import csv,json,math,pathlib,time,urllib.request
P=pathlib.Path(__file__).resolve().parent
BASE='https://api.cartolafc.globo.com/'
def get(path):
    req=urllib.request.Request(BASE+path,headers={'Accept':'application/json','User-Agent':'CartolaAnalytics/0.5'})
    with urllib.request.urlopen(req,timeout=20) as r:
        return json.load(r)
def main():
    out=P/'coleta';out.mkdir(exist_ok=True)
    audit={};rows=[]
    roles={1:'GOL',2:'LAT',3:'ZAG',4:'MEI',5:'ATA'}
    try:
        clubs=get('clubes');current=int(get('mercado/status')['rodada_atual'])
        if not 1<=current<=38: raise ValueError('rodada atual inválida')
    except Exception as e:
        (out/'auditoria.json').write_text(json.dumps({'erro_inicial':str(e)},ensure_ascii=False))
        raise
    for rd in range(1,min(current-1,36)+1):
        try:
            p=get(f'partidas/{rd}');d=get(f'atletas/pontuados/{rd}')
            if int(d.get('rodada',d.get('rodada_atual',-1)))!=rd: raise ValueError('rodada não identificada no payload')
            if 'finalizada' in d and d['finalizada'] is not True: raise ValueError('pontuação não finalizada')
            if int(p.get('rodada',p.get('rodada_atual',rd)))!=rd: raise ValueError('partidas de rodada divergente')
            match={}
            for m in p['partidas']:
                if not m.get('valida'): continue
                a,b=m['clube_casa_id'],m['clube_visitante_id']
                if a in match or b in match: raise ValueError('mais de uma partida por clube')
                match[a]=(b,'casa');match[b]=(a,'fora')
            batch=[]
            for aid,a in d['atletas'].items():
                c=a.get('clube_id');pos=roles.get(a.get('posicao_id'));n=a.get('apelido');pts=a.get('pontuacao');sc=a.get('scout')
                if c not in match or not pos or not n or not isinstance(pts,(int,float)) or not math.isfinite(pts) or not isinstance(sc,dict): continue
                if not all(isinstance(v,(int,float)) and math.isfinite(v) and v>=0 for v in sc.values()): continue
                o,m=match[c]
                batch.append(dict(rodada=rd,clube=clubs[str(c)]['abreviacao'],jogador=n,posicao=pos,adversario=clubs[str(o)]['abreviacao'],mando=m,pontos=pts,scouts=sc,fonte=BASE+f'atletas/pontuados/{rd}',atleta_id=str(aid)))
            keys=[(x['clube'],x['jogador']) for x in batch]
            if len(keys)!=len(set(keys)): raise ValueError('nomes duplicados na rodada')
            rows.extend(batch);audit[rd]={'registros':len(batch),'estado':'cobertura não certificada','atletas_retornados':len(d['atletas']),'clubes_validos':len(match)}
        except Exception as e: audit[rd]={'erro':str(e)}
        time.sleep(.5)
    (out/'auditoria.json').write_text(json.dumps(audit,ensure_ascii=False,indent=2),encoding='utf-8')
    (out/'historico.json').write_text(json.dumps(rows,ensure_ascii=False),encoding='utf-8')
    print(f'{len(rows)} registros históricos aceitos')
    if not rows: raise SystemExit('Nenhum registro verificável; nenhuma publicação.')
if __name__=='__main__':main()
