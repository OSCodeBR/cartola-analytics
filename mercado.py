"""Exporta snapshot de mercado para importação local. Não publica dados da API."""
import json, math
from datetime import datetime, timezone
from coletar import get, P
def main():
    out=P/'mercado';out.mkdir(exist_ok=True)
    before=get('mercado/status')
    data=get('atletas/mercado')
    after=get('mercado/status')
    rd=int(before['rodada_atual'])
    if rd!=int(after['rodada_atual']) or not 1<=rd<=38:
        raise ValueError('Rodada mudou durante coleta')
    clubs=data.get('clubes') or get('clubes')
    roles={1:'GOL',2:'LAT',3:'ZAG',4:'MEI',5:'ATA',6:'TEC'}
    rows=[];seen=set()
    for a in data['atletas']:
        aid=str(a['atleta_id']); club=clubs.get(str(a['clube_id']),{})
        name=a.get('apelido'); pos=roles.get(a.get('posicao_id')); price=a.get('preco_num')
        if not name or not club.get('abreviacao') or not pos or not isinstance(price,(int,float)) or not math.isfinite(price) or price<0: continue
        if aid in seen: raise ValueError('ID duplicado')
        seen.add(aid)
        photo=str(a.get('foto') or '').replace('FORMATO','140x140')
        rows.append(dict(id=aid,clube=club['abreviacao'],nome=name,nome_completo=a.get('nome') or '',posicao=pos,preco=price,status=a.get('status_id'),foto=photo,media=a.get('media_num'),jogos=a.get('jogos_num')))
    if not rows: raise ValueError('Mercado vazio')
    snapshot=dict(rodada=rd,coletado_em=datetime.now(timezone.utc).isoformat(),fonte='https://api.cartolafc.globo.com/atletas/mercado',status_mercado=after.get('status_mercado'),atletas=rows)
    (out/'mercado.json').write_text(json.dumps(snapshot,ensure_ascii=False,allow_nan=False),encoding='utf-8')
    print(f'Rodada {rd}: {len(rows)} atletas com preço e identificação')
if __name__=='__main__':main()
