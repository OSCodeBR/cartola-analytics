"""Offline tests for collectors. No network access, no actual Cartola data."""
import copy
import json
import pathlib
import tempfile
import unittest
from unittest.mock import patch
import coletar
import mercado

CLUBS={'1':{'abreviacao':'AAA'},'2':{'abreviacao':'BBB'}}
MATCH={'rodada':1,'partidas':[{'valida':True,'clube_casa_id':1,'clube_visitante_id':2}]}
PLAYER={'clube_id':1,'posicao_id':5,'apelido':'Atleta A','pontuacao':-2.5,'scout':{'FC':1}}
MARKET={'atleta_id':10,'clube_id':1,'posicao_id':5,'apelido':'Atleta A','preco_num':6.25,'status_id':7,'foto':'https://example.invalid/FORMATO','media_num':4.0,'jogos_num':5}

class CollectorTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root=pathlib.Path(self.tmp.name)
        deny=patch('urllib.request.urlopen',side_effect=AssertionError('Network forbidden in test'))
        deny.start()
        self.addCleanup(deny.stop)
    def history(self, payload, match=None, current=2):
        responses={'clubes':CLUBS,'mercado/status':{'rodada_atual':current},'partidas/1':MATCH if match is None else match,'atletas/pontuados/1':payload}
        with patch.object(coletar,'P',self.root),patch.object(coletar,'get',side_effect=lambda k:copy.deepcopy(responses[k])),patch.object(coletar.time,'sleep'):
            coletar.main()
    def read(self,relative):
        return json.loads((self.root/relative).read_text(encoding='utf-8'))
    def test_history_filters_and_mapping(self):
        self.history({'rodada':1,'finalizada':True,'atletas':{'10':PLAYER,'11':{**PLAYER,'clube_id':2,'apelido':'Atleta B','pontuacao':5},'12':{**PLAYER,'scout':{'FC':-1}},'13':{**PLAYER,'pontuacao':float('nan')},'14':{**PLAYER,'posicao_id':6}}})
        rows=self.read('coleta/historico.json')
        self.assertEqual(len(rows),2)
        self.assertEqual((rows[0]['atleta_id'],rows[0]['mando'],rows[0]['adversario'],rows[0]['pontos']),('10','casa','BBB',-2.5))
        self.assertEqual((rows[1]['clube'],rows[1]['mando'],rows[1]['adversario']),('BBB','fora','AAA'))
        self.assertEqual(self.read('coleta/auditoria.json')['1']['registros'],2)
    def test_shared_nickname_different_ids(self):
        self.history({'rodada':1,'atletas':{'10':PLAYER,'11':PLAYER}})
        self.assertEqual([r['atleta_id'] for r in self.read('coleta/historico.json')], ['10','11'])

    def test_partial_run_preserves_diagnostics_and_fails(self):
        with self.assertRaises(SystemExit):
            self.history({'rodada':1,'atletas':{'10':PLAYER}}, current=3)
        self.assertEqual(len(self.read('coleta/historico.json')), 1)
        self.assertIn('erro', self.read('coleta/auditoria.json')['2'])

    def test_last_round_requires_explicit_final_score(self):
        for final in (False, None, True):
            def response(path):
                if path == 'clubes': return CLUBS
                if path == 'mercado/status': return {'rodada_atual':38}
                rd = int(path.split('/')[-1])
                if path.startswith('partidas/'): return {**MATCH,'rodada':rd}
                payload = {'rodada':rd,'atletas':{'10':PLAYER}}
                if final is not None: payload['finalizada'] = rd < 38 or final
                return payload
            with self.subTest(final=final), patch.object(coletar, 'P', self.root), patch.object(coletar,'get',side_effect=response), patch.object(coletar.time,'sleep'):
                coletar.main()
                expected_last = 38 if final is True else 37
                self.assertEqual([r['rodada'] for r in self.read('coleta/historico.json')], list(range(1,expected_last+1)))

    def test_wrong_round(self):
        with self.assertRaises(SystemExit): self.history({'rodada':2,'atletas':{'10':PLAYER}})
        self.assertIn('rodada',self.read('coleta/auditoria.json')['1']['erro'])
        self.assertEqual(self.read('coleta/historico.json'),[])
    def test_unfinalized(self):
        with self.assertRaises(SystemExit): self.history({'rodada':1,'finalizada':False,'atletas':{'10':PLAYER}})
        self.assertIn('não finalizada',self.read('coleta/auditoria.json')['1']['erro'])
    def test_duplicate_club(self):
        with self.assertRaises(SystemExit): self.history({'rodada':1,'atletas':{'10':PLAYER}},{**MATCH,'partidas':MATCH['partidas']*2})
        self.assertIn('mais de uma partida',self.read('coleta/auditoria.json')['1']['erro'])
    def test_invalid_match_excluded(self):
        with self.assertRaises(SystemExit): self.history({'rodada':1,'atletas':{'10':PLAYER}},{**MATCH,'partidas':[{**MATCH['partidas'][0],'valida':False}]})
        self.assertEqual(self.read('coleta/historico.json'),[])
    def market(self, players, rounds=(37,37)):
        with patch.object(mercado,'P',self.root),patch.object(mercado,'get',side_effect=[{'rodada_atual':rounds[0]}, {'clubes':CLUBS,'atletas':players},{'rodada_atual':rounds[1],'status_mercado':1}]):
            mercado.main()
    def test_market_filters(self):
        self.market([MARKET,{**MARKET,'atleta_id':11,'preco_num':-1},{**MARKET,'atleta_id':12,'preco_num':float('inf')},{**MARKET,'atleta_id':13,'posicao_id':6,'apelido':'Tecnico'}])
        result=self.read('mercado/mercado.json')
        self.assertEqual(result['rodada'],37)
        self.assertEqual([a['id'] for a in result['atletas']],['10','13'])
        self.assertEqual(result['atletas'][0]['foto'],'https://example.invalid/140x140')
        self.assertEqual(result['atletas'][1]['posicao'],'TEC')
    def test_market_round_changes(self):
        with self.assertRaisesRegex(ValueError,'Rodada mudou'): self.market([MARKET],(37,38))
        self.assertFalse((self.root/'mercado/mercado.json').exists())
    def test_market_duplicate_id(self):
        with self.assertRaisesRegex(ValueError,'ID duplicado'): self.market([MARKET,MARKET])
        self.assertFalse((self.root/'mercado/mercado.json').exists())
    def test_market_empty(self):
        with self.assertRaisesRegex(ValueError,'Mercado vazio'): self.market([])
    def test_initial_failure_audited(self):
        with patch.object(coletar,'P',self.root),patch.object(coletar,'get',side_effect=OSError('fixture offline')):
            with self.assertRaises(OSError): coletar.main()
        self.assertIn('fixture offline',self.read('coleta/auditoria.json')['erro_inicial'])

if __name__=='__main__': unittest.main()
