"""Display text -> speakable English text (for the TTS model only)."""
import re
CYR = r'[А-Яа-яЁё]'
MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December'
try:
    from num2words import num2words
except ImportError:
    num2words = None

def _ord(n): return num2words(int(n), to='ordinal')
def _card(n): return num2words(int(n))

# custom pronunciations (misaki phonemes, American), used as [word](/ph/)
LEX = {
 'Aigerim': 'ˌIɡəɹˈim', 'Arman': 'ɑɹmˈɑn', 'Asel': 'ɑsˈɛl', 'Aidar': 'Idˈɑɹ', 'Aigul': 'Iɡˈul',
 'Timur': 'tɪmˈʊɹ', 'Dana': 'dˈɑnə', 'Dina': 'dˈinə', 'Ali': 'ɑlˈi', 'Aliya': 'ɑlˈijə',
 'Shymbulak': 'ʃˌɪmbʊlˈɑk', 'Burabay': 'bˌʊɹɑbˈI', 'Taraz': 'tɑɹˈɑz', 'Shymkent': 'ʃɪmkˈɛnt',
 'Astana': 'ˌɑstɑnˈɑ', 'Nauryz': 'nˌWɹˈɪz', 'Röntgen': 'ɹˈɛntɡən', 'Akhmetovs': 'ɑkmˈɛtəvz',
 'Akhmetov': 'ɑkmˈɛtəv', 'Abay': 'ɑbˈI',
 'Madina': 'mɑdˈinə', 'Abai': 'ɑbˈI', 'Sarsenova': 'sɑɹsˈɛnəvə', 'Akhmetova': 'ɑkmˈɛtəvə',
 'Alakol': 'ˌɑlɑkˈOl', 'Balkhash': 'bɑlkˈɑʃ', 'Bek': 'bˈɛk', 'Dinara': 'dinˈɑɹə', 'Ili': 'ˈili',
 'Ivanov': 'ˌivənˈɔf', 'Kaindy': 'kˌIndˈi', 'Kapchagay': 'kˌɑpʧɑɡˈI', 'Kaspi': 'kˈɑspi',
 'Medix': 'mˈɛdɪks', 'Ospanova': 'ɑspˈɑnəvə', 'Tengri': 'tɛŋɡɹˈi', 'Tian': 'tjˈɛn', 'Shan': 'ʃˈɑn',
 'Uralsk': 'ʊɹˈɑlsk', 'Ural': 'jˈʊɹəl', 'Rixos': 'ɹˈɪksOs', 'Coffeemania': 'kˌɔfimˈAniə',
 'dombra': 'dɑmbɹˈɑ', 'Shh': 'ʃː', 'Kim': 'kˈɪm', 'Lenovo': 'lənˈOvO', 'Samsung': 'sˈæmsʌŋ',
 'Starbucks': 'stˈɑɹbʌks', 'Microsoft': 'mˈIkɹəsˌɔft', 'Tolstoy': 'tˈOlstY', 'Eiffel': 'ˈIfᵊl',
 'Gogh': 'ɡˈO', 'Harvard': 'hˈɑɹvəɹd', 'Hilton': 'hˈɪltᵊn', 'Hyde': 'hˈId', 'Wilhelm': 'vˈɪlhɛlm',
 'Caspian': 'kˈæspiən', 'cafés': 'kæfˈAz', 'café': 'kæfˈA', 'spilt': 'spˈɪlt', 'bookshop': 'bˈʊkʃˌɑp',
 'McDonald': 'məkdˈɑnᵊld', 'Turkestan': 'tˌʊɹkɪstˈɑn', 'Tole': 'tˈOlɛ',
}

# homographs fixed for one phrase: display text -> [(word, phonemes per occurrence)]
HOMO = {
 "The more you read, the more you learn.": [('read', ['ɹˈid'])],
 "Have you read today's newspaper?": [('read', ['ɹˈɛd'])],
 "Have you read anything by Abai?": [('read', ['ɹˈɛd'])],
 "read, read, read": [('read', ['ɹˈid', 'ɹˈɛd', 'ɹˈɛd'])],
 "I read before going to bed.": [('read', ['ɹˈid'])],
 "What time does the pharmacy close?": [('close', ['klˈOz'])],
 "I heard the door close.": [('close', ['klˈOz'])],
 "tear, tore, torn": [('tear', ['tˈɛɹ'])],
 "tear": [('tear', ['tˈɛɹ'])],
}

def fix_homographs(text, s):
    s = re.sub(r'(?<![\w\[])used(?= to\b)', '[used](/jˈust/)', s)       # used to / be used to: /juːst/
    s = re.sub(r'(?<![\w\[])use(?= to\b)', '[use](/jˈus/)', s)          # did you use to: /juːs/
    for word, phs in HOMO.get(text, []):
        it = iter(phs + [phs[-1]] * 10)
        s = re.sub(r'(?<![\w\[])' + word + r'\b', lambda m: '[' + m.group(0) + '](/' + next(it) + '/)', s)
    return s

def speakable(t, verb=False, extra_lex=None):
    s = t
    s = re.sub(r'\s*\[[^\]]*\](?!\()', '', s)                                  # [t] [d] [ɪd] sound labels
    s = re.sub(r'\s*\([^()]*(?:' + CYR + r'|=|→)[^()]*\)', '', s)           # (рус. пояснение), (= ...), (a → b)
    s = re.sub(r'^[^:]*' + CYR + r'[^:]*:\s*', '', s)                       # Russian label: ...
    s = re.sub(r'\s*\([^()]*:[^()]*\)', '', s)                              # (He said: "...")
    if verb:
        s = re.sub(r'\s*\(([^()]*)\)', r', \1', s)                          # got (gotten) -> got, gotten
    s = re.sub(r'\s*\((the [^()]*)\)\s*', r', \1, ', s)                     # (the WHO) -> , the WHO,
    s = re.sub(r'\(([^()]{1,30})\)', r'\1', s)                              # optional words: (that) -> that
    s = re.sub(r'(?<![А-Яа-яЁё])или(?![А-Яа-яЁё])', 'or', s)
    s = re.sub(CYR + r'+', '', s)
    s = re.sub(r'[↗↘↓]', '', s)
    s = re.sub(r'\s*·\s*', ', ', s)
    s = re.sub(r'(?<=["”])\s*→\s*(?=["“])', ', ', s)
    s = re.sub(r'(?<=[.?!"”…])\s*→\s*', ' ', s); s = re.sub(r'\s*→\s*', '. ', s)
    s = re.sub(r'(?<=[.?!"”…])\s+/\s+', ' ', s); s = re.sub(r'\s+/\s+', ', or ', s)
    s = re.sub(r'\s+\+\s+', ', ', s)
    # numbers that the phonemizer would misread
    s = re.sub(r'(\d+)\s*°C', lambda m: _card(m.group(1)) + ' degrees Celsius', s)
    s = re.sub(r'\b(\d{1,2}):(\d{2})\b', lambda m: _card(m.group(1)) + ' ' + (
        "o'clock" if m.group(2) == '00' else ('oh ' + _card(m.group(2)[1]) if m.group(2)[0] == '0' else _card(m.group(2)))), s)
    s = re.sub(r'\b(\d{1,2}) (' + MONTHS + r')\b', lambda m: 'the ' + _ord(m.group(1)) + ' of ' + m.group(2), s)
    s = re.sub(r'\b(\d[\d,]*)\s*km\b', lambda m: m.group(1) + ' kilometers', s)
    s = re.sub(r'\bcall 112\b', 'call one one two', s)
    # tidy
    s = re.sub(r'\s+([,.?!;:])', r'\1', s)
    s = re.sub(r',\s*,', ',', s); s = re.sub(r',\s*([.?!])', r'\1', s)
    s = re.sub(r'([.?!])\s*,', r'\1', s)
    s = re.sub(r'^[\s,;:.]+', '', s)
    s = re.sub(r'\s+', ' ', s).strip()
    s = fix_homographs(t, s)
    lex = dict(LEX); lex.update(extra_lex or {})
    for w, ph in lex.items():
        s = re.sub(r'(?<![\w\[])' + re.escape(w) + r"'s\b", '[' + w + "'s](/" + ph + 'z/)', s)
        s = re.sub(r'(?<![\w\[])' + re.escape(w) + r'\b(?!\'s)', '[' + w + '](/' + ph + '/)', s)
    return s
