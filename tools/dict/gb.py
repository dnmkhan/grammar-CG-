"""Sounds of the dictionary, British: the same phonemes go to the voice and, as usual IPA, to the screen, so what is seen is what is heard.
Run with the environment of tools/audio (misaki). Words from misaki's checked British list; the rest from espeak-ng."""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path[:0] = [HERE, os.path.join(ROOT, 'tools', 'audio')]
MAP = {'A': 'eɪ', 'I': 'aɪ', 'O': 'əʊ', 'Q': 'əʊ', 'W': 'aʊ', 'Y': 'ɔɪ', 'ʤ': 'dʒ', 'ʧ': 'tʃ', 'ᵊ': 'ə', 'ᵻ': 'ɪ', 'ɹ': 'r', 'ɾ': 't', 'T': 't', 'ɡ': 'g', 'ɛ': 'e', 'a': 'æ', 'ɐ': 'ə'}


def ipa(ph):
    """Kokoro's phonemes → the notation of dictionaries"""
    return ''.join(MAP.get(c, c) for c in ph).replace('eː', 'eə').replace('əː', 'ɜː').replace('ææ', 'æ').strip()
