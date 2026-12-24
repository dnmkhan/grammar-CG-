"""British phonemes for everything the dictionary says (words, expressions, examples) → content/dict/ipa.json (for the screen)
and /tmp/dxa/items.json (for tools/audio/record_dict.py). Needs misaki: python tools/dict/sounds.py"""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path[:0] = [HERE, os.path.join(ROOT, 'tools'), os.path.join(ROOT, 'tools', 'audio')]
import ipa as RP, dict_parse
from gb import ipa as show
from tts_text import speakable
from misaki import en, espeak

# a word read alone: two readings are both shown, the first one is spoken
PH = {'live': 'lˈɪv', 'asap': 'ˌAˌɛsˌAˈpiː', 'uae': 'jˌuːˌAˈiː', 'shymkent': 'ʃɪmkˈɛnt', 'almaty': 'ˌalmɑːtˈiː', 'where': 'wˈɛː', 'an': 'an', 'a': 'A', 'the': 'ðə', 'mall': 'mˈɔːl', 'drawer': 'dɹˈɔː',
      'august': 'ˈɔːɡəst', 'etc': 'ɪtsˈɛtɹə', 'gonna': 'ɡˈɒnə', 'policewoman': 'pəlˈiːswˌʊmən', 'saline': 'sˈAlIn', 'record': 'ɹˈɛkɔːd', 'nauryz': 'nWɹˈɪz', 'beshbarmak': 'bˌɛʃbɑːmˈɑːk', 'tenge': 'tˈɛŋɡA',
      'dombra': 'dɒmbɹˈɑː', 'pulmonologist': 'pˌʌlmənˈɒləʤɪst', 'otolaryngologist': 'ˌQtQlˌaɹɪŋɡˈɒləʤɪst', 'handwrite': 'hˈandɹIt', 'eg': 'ˌiːʤˈiː', 'close': 'klˈQz', 'tear': 'tˈɛː', 'wound': 'wˈuːnd', 'use': 'jˈuːz',
      'gymnastics': 'ʤɪmnˈastɪks', 'epidemiology': 'ˌɛpɪdˌiːmiˈɒləʤi', 'tuberculosis': 'ʧuːbˌɜːkjʊlˈQsɪs', 'defibrillator': 'dɪfˈɪbɹɪlAtə', 'procrastinate': 'pɹəkɹˈastɪnAt', 'plaster': 'plˈɑːstə', 'wherever': 'wɛːɹˈɛvə', 'minute': 'mˈɪnɪt', 'lead': 'lˈiːd', 'read': 'ɹˈiːd', 'wind': 'wˈɪnd', 'present': 'pɹˈɛzᵊnt', 'object': 'ˈɒbʤɛkt', 'desert': 'dˈɛzət', 'separate': 'sˈɛpɹət', 'content': 'kˈɒntɛnt', 'id': 'ˌIdˈiː', 'us': 'ˈʌs', 'am': 'ˈam', 'sth': 'sˈʌmθɪŋ', 'sb': 'sˈʌmbədi', 'mr': 'mˈɪstə', 'mrs': 'mˈɪsɪz', 'dr': 'dˈɒktə', 'sec': 'sˈɛk', 'adj': 'ˈaʤɪktɪv', 'adv': 'ˈadvɜːb', 'pm': 'pˌiːˈɛm', 'tv': 'tˌiːvˈiː', 'ecg': 'ˌiːsˌiːʤˈiː', 'mri': 'ˌɛmˌɑːɹˈI', 'ct': 'sˌiːtˈiː', 'cbc': 'sˌiːbˌiːsˈiː', 'dna': 'dˌiːˌɛnˈA', 'uv': 'jˌuːvˈiː', 'pc': 'pˌiːsˈiː', 'usa': 'jˌuːˌɛsˈA', 'uk': 'jˌuːkˈA'}
TWO = {'live': 'lɪv, laɪv', 'a': 'ə, eɪ', 'the': 'ðə, ðiː', 'use': 'juːz, juːs', 'record': 'ˈrekɔːd, rɪˈkɔːd', 'present': 'ˈprezənt, prɪˈzent', 'close': 'kləʊz, kləʊs', 'tear': 'teə, tɪə', 'object': 'ˈɒbdʒekt, əbˈdʒekt', 'desert': 'ˈdezət, dɪˈzɜːt',
       'separate': 'ˈseprət, ˈsepəreɪt', 'graduate': 'ˈgrædʒuət, ˈgrædʒueɪt', 'read': 'riːd', 'an': 'æn, ən', 'used': 'juːzd, juːst', 'excuse': 'ɪkˈskjuːz, ɪkˈskjuːs', 'increase': 'ɪnˈkriːs, ˈɪnkriːs'}
LEX = {'Samarkand': 'sˌaməkˈand', 'PC': 'pˌiːsˈiː', 'ID': 'ˌIdˈiː', 'pm': 'pˌiːˈɛm', 'Auezov': 'ˈWɛzɒv', 'Nauryz': 'nWɹˈɪz', 'nauryz': 'nWɹˈɪz', 'kozhe': 'kˈQʒə', 'Charyn': 'ʧɑːɹˈɪn', 'Kumis': 'kˈuːmɪs', 'Dana': 'dˈɑːnə', 'Mendeleev': 'mˌɛndəlˈAɛv', 'Chekhov': 'ʧˈɛkɒf', 'Aliyeva': 'ɑːlˈijɛvə', 'Shymkent': 'ʃɪmkˈɛnt', 'Beshbarmak': 'bˌɛʃbɑːmˈɑːk',
       'Kim': 'kˈɪm', 'Dimash': 'dɪmˈaʃ', 'handwrites': 'hˈandɹIts', 'pulmonologist': PH['pulmonologist'], 'otolaryngologist': PH['otolaryngologist'], 'Timur': 'tɪmˈʊə', 'Almaty': PH['almaty'], 'Abai': 'əbˈI', 'ECG': PH['ecg'], 'CT': PH['ct'], 'CBC': PH['cbc'], 'TV': PH['tv'], 'GP': 'ʤˌiːpˈiː', 'asap': PH['asap'], 'Dr': 'dˈɒktə'}
# one spelling, two readings: which one is right in this sentence
HOMO = [(r'\bread(?= (before bed|in my spare|books))', 'ɹˈiːd'), (r'(?<=thing you )read', 'ɹˈiːd'), (r"\bread(?= (it in the last|about it in today|a book on nutrition))", 'ɹˈɛd'), (r'\bTears\b', 'tˈɪəz'), (r'\bTear\b(?=s)', 'tˈɪə'), (r'\bclose(?= to Kazakh)', 'klˈQs'), (r'\bseparate(?= rooms)', 'sˈɛpɹət'), (r'\bSeparate(?= the)', 'sˈɛpəɹAt'),
        (r'\bwounded\b', 'wˈuːndɪd'), (r'\bwound\b', 'wˈuːnd'), (r'\bdeserted\b', 'dɪzˈɜːtɪd'), (r'\bobjected\b', 'əbʤˈɛktɪd'), (r'\bpresented\b', 'pɹɪzˈɛntɪd'), (r'\brecord\b', 'ɹˈɛkɔːd'), (r'\blive\b', 'lˈɪv'), (r'\bpresent\b', 'pɹˈɛzᵊnt')]
K = dict_parse.fnv


def liner(g):
    """the phonemes of a whole sentence, with our own sounds for names and for words with two readings"""
    def line(t):
        s = t.replace('«', '"').replace('»', '"').replace(' – ', ' ')
        s = speakable(s).replace('jˈust/', 'jˈuːst/')          # first the general rules, then our own sounds: the rules would eat the brackets
        for a, b in HOMO: s = re.sub(r'(?<!\[)' + a, lambda m: f'[{m[0]}](/{b}/)', s)
        for a, b in LEX.items(): s = re.sub(rf"(?<![\w\[]){re.escape(a)}(?![\w\]])", f'[{a}](/{b}/)', s)
        return g(s)[0]
    return line


def main():
    g = en.G2P(trf=False, british=True, fallback=espeak.EspeakFallback(british=True))
    core = dict_parse.parse(); ipa = {}; items = []; seen = set()
    def put(text, ph, pack):
        k = K(text)
        if k not in seen: seen.add(k); items.append({'k': k, 'text': text, 'ph': ph, 'pack': pack})
    line = liner(g)
    out = []
    for i, (w, _) in enumerate(core['w']):
        ph = PH.get(w.lower()) or g(w)[0]
        ipa[w] = TWO.get(w.lower()) or RP.fix(show(ph))
        out.append((w, ph))
        pack = f'd{i // 14:03d}'
        put(w, ph + '.', pack)
        for k, e, r in core['ex'].get(w, []): put(e, line(e), pack)
    for i, p in enumerate(core['ph']): put(p[0], line(p[0]) + '.', f'dp{i // 45:02d}')
    json.dump(ipa, open(os.path.join(ROOT, 'content', 'dict', 'ipa.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    # the big layer: the same checked list of sounds where it knows the word
    B = os.path.join(ROOT, 'data', 'dict-base.json'); base = json.load(open(B, encoding='utf-8')); G = g.lexicon.golds; n = 0
    for e in base['w']:
        if ' ' not in e[0] and (e[0] in G or e[0].lower() in G): e[1] = RP.fix(show(g(e[0])[0])); n += 1
    json.dump(base, open(B, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':')); print('big layer:', n, 'of', len(base['w']), 'from the checked list')
    os.makedirs('/tmp/dxa', exist_ok=True); json.dump(items, open('/tmp/dxa/items.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    print(len(ipa), 'transcriptions,', len(items), 'recordings')


if __name__ == '__main__': main()
