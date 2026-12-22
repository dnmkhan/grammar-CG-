"""One accent for all transcriptions: British, as in the course. Wiktionary mixes accents (have = «heɪv» of New Zealand), so espeak-ng
(rules + its own list of exceptions) gives the sounds; here its notation becomes the usual dictionary one. FIX = checked by hand."""
import re, subprocess
ON = 'p b t d k g tʃ dʒ f v θ ð s z ʃ m n l r w j h pr br tr dr kr gr fr θr ʃr pl bl kl gl fl sl sm sn sp st sk sw tw dw kw gw θw skw spr str skr spl spj stj skj pj bj tj dj kj fj vj mj nj lj hj sj gj'.split()
ON.sort(key=len, reverse=True)
FIX = {'mall': 'mɔːl', 'one': 'wʌn', 'quiet': 'ˈkwaɪət', 'diet': 'ˈdaɪət', 'angina': 'ænˈdʒaɪnə', 'pasta': 'ˈpæstə', 'gymnastics': 'dʒɪmˈnæstɪks', 'plastic': 'ˈplæstɪk', 'saline': 'ˈseɪlaɪn', 'tear': 'teə, tɪə', 'live': 'lɪv', 'read': 'riːd', 'lead': 'liːd', 'wind': 'wɪnd', 'close': 'kləʊz, kləʊs',
       'use': 'juːz, juːs', 'record': 'rɪˈkɔːd, ˈrekɔːd', 'present': 'ˈprezənt, prɪˈzent', 'produce': 'prəˈdjuːs', 'object': 'ˈɒbdʒɪkt', 'a': 'ə, eɪ', 'the': 'ðə, ðiː', 'kazakh': 'ˈkæzæk', 'house': 'haʊs', 'excuse': 'ɪkˈskjuːz, ɪkˈskjuːs', 'minute': 'ˈmɪnɪt', 'row': 'rəʊ', 'bow': 'bəʊ', 'wound': 'wuːnd', 'content': 'ˈkɒntent', 'export': 'ˈekspɔːt', 'import': 'ˈɪmpɔːt', 'increase': 'ɪnˈkriːs, ˈɪnkriːs', 'permit': 'pəˈmɪt', 'separate': 'ˈseprət', 'estimate': 'ˈestɪmeɪt', 'sure': 'ʃɔː, ʃʊə', 'tour': 'tʊə, tɔː',
       'cardiology': 'ˌkɑːdiˈɒlədʒi', 'cardiologist': 'ˌkɑːdiˈɒlədʒɪst', 'husband': 'ˈhʌzbənd', 'scissors': 'ˈsɪzəz', 'mausoleum': 'ˌmɔːzəˈliːəm', 'procrastinate': 'prəˈkræstɪneɪt', 'passive': 'ˈpæsɪv', 'shymkent': 'ʃɪmˈkent', 'tenge': 'ˈteŋgeɪ', 'kazakhstan': 'ˌkæzækˈstɑːn', 'used': 'juːzd, juːst', 'drawing': 'ˈdrɔːɪŋ', 'eg': 'ˌiːˈdʒiː', 'uae': 'ˌjuː eɪ ˈiː', 'ours': 'aʊəz', 'none': 'nʌn', 'no one': 'ˈnəʊ wʌn', 'whereas': 'weərˈæz', 'rural': 'ˈrʊərəl', 'plural': 'ˈplʊərəl', 'nauseous': 'ˈnɔːziəs', 'transfer': 'trænsˈfɜː, ˈtrænsfɜː', 'european': 'ˌjʊərəˈpiːən', 'than': 'ðæn, ðən', 'and': 'ænd, ənd', 'until': 'ənˈtɪl', 'employee': 'ɪmˈplɔɪiː', 'etc': 'etˈsetrə', 'painkiller': 'ˈpeɪnkɪlə', 'graduate': 'ˈgrædʒuət, ˈgrædʒueɪt', 'transport': 'ˈtrænspɔːt', 'vegetable': 'ˈvedʒtəbəl', 'desert': 'ˈdezət', 'again': 'əˈgen'}


def fix(s):
    s = s.replace('_', '').replace('ɹ', 'r').replace('ɡ', 'g').replace('ɐ', 'ə').replace('ɛ', 'e').replace('iə', 'ɪə').replace('ʊɹ', 'ʊr').replace('ɾ', 't').replace('n̩', 'ən').replace('l̩', 'əl').replace('əl̩', 'əl').replace('ææ', 'æ').strip()
    s = re.sub(r'ɪ(?=$|[ ])', 'i', s) if re.search(r'[^aeɔ]ɪ$', s) else s
    out = []
    for w in s.split(' '):
        for m in ('ˈ', 'ˌ'):                               # the mark goes to the beginning of the syllable, not to the vowel
            i = w.find(m)
            while i > 0:
                left = w[:i]
                if re.fullmatch('[^aeiouæɑɒɔəɜɪʊʌː]*', left): w = m + left + w[i + 1:]; i = w.find(m, 1); continue
                o = next((x for x in ON if left.endswith(x) and x), '')
                j = i - len(o); w = w[:j] + m + w[j:i] + w[i + 1:]; i = w.find(m, j + 1)
        vow = len(re.findall('(?:aɪə|aʊə|eɪ|aɪ|ɔɪ|əʊ|aʊ|ɪə|eə|ʊə|[aeiouæɑɒɔəɜɪʊʌ]ː?)', w.replace('ˈ', '.').replace('ˌ', '.')))
        out.append(w.replace('ˈ', '') if vow == 1 and ' ' not in s else w)
    r = re.sub(r'^([ɪeʌ]|kə)ŋ(?=ˈ[kg])', r'\1n', ' '.join(out))
    i = r.find('ˈ')
    return (r[:i] + r[i:].replace('ˌ', '')).replace('wɒn', 'wʌn') if i >= 0 else r.replace('wɒn', 'wʌn')


def ipa(words):
    words = list(words)
    r = subprocess.run(['espeak-ng', '-v', 'en-gb-x-rp', '-q', '--ipa=1'], input='\n'.join(w.replace('.', '') for w in words), capture_output=True, text=True, check=True).stdout.rstrip('\n').split('\n')
    assert len(r) == len(words), (len(r), len(words))
    return {w: FIX.get(w) or fix(x) for w, x in zip(words, r)}
