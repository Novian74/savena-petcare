"""
Retrieval leksikal dari knowledge base dan FAQ Savena.

BM25 (kata) + TF-IDF karakter (tahan typo/imbuhan), dengan ekspansi sinonim
Skor digabung dan konteks hanya diteruskan bila cukup relevan.
"""

import math
import os
import re
from collections import Counter

from savena_ai.services.tfidf import characters, tfidf

from savena_ai.core.config import settings
from savena_ai.core.text import normalize_text


STOPWORDS = set(
    "ada apa yang di ke dari dan atau ini itu ya kak min dok dong sih kah saya aku mau bisa tidak "
    "bagaimana berapa untuk dengan the a is do you nggih kalau harus cara sama buat lagi".split()
)


SYNONYMS = {
    r"\b(titip|mudik|boarding)": "pet hotel penitipan",
    r"\b(mandi|salon|kutu)": "grooming",
    r"\b(steril|kastrasi)": "operasi steril booking",
    r"\b(mana|loc|maps|daerah|rute)\b": "alamat lokasi",
    r"\b(open|jam|praktek|praktik|tutup|buka)\b": "jam operasional buka",
    r"\b(jadwal|senin|selasa|rabu|kamis|jumat|sabtu|minggu)\b": "jam buka klinik",
    r"\b(wa|whatsapp|kontak|nomor)\b": "whatsapp resmi hubungi",
    r"\b(qris|bayar|transfer|cash)\b": "metode pembayaran",
    r"\b(jual|beli|stok|sedia)\b": "produk pakan vitamin obat cacing",
    r"\bsapa dokter|\bsiapa dokter|\bdokter\b": "dokter penanggung jawab drh",
    r"\btanda tangan|formulir": "informed consent persetujuan",
}


def expand_query(query: str) -> str:
    clean = normalize_text(query)
    extra = [terms for pattern, terms in SYNONYMS.items() if re.search(pattern, clean)]
    return " ".join([clean, *extra])


def tokenize(text: str) -> list[str]:
    return [w for w in normalize_text(text).split() if w not in STOPWORDS and len(w) > 1]


class KnowledgeService:
    def __init__(self, knowledge_paths):
        if isinstance(knowledge_paths, (str, os.PathLike)):
            knowledge_paths = [knowledge_paths]
        self.knowledge_paths = [str(p) for p in knowledge_paths]
        self.chunks: list[str] = []
        self.load_knowledge()

    # chunking
    @staticmethod
    def _chunk_markdown(text: str) -> list[str]:
        sections = re.split(r"(?=^## )|^---\s*$", text, flags=re.MULTILINE)
        return [s.strip() for s in sections if s and len(s.strip()) > 80]

    @staticmethod
    def _chunk_faq(text: str) -> list[str]:
        """Satu chunk = satu pasang Q/A."""
        chunks = []
        for block in re.split(r"\n(?=Q:)", text):
            block = re.sub(r"^#.*$", "", block, flags=re.MULTILINE).strip()
            if block.startswith("Q:") and "A:" in block:
                chunks.append(re.sub(r"\n+", "\n", block))
        return chunks

    def load_knowledge(self):
        for path in self.knowledge_paths:
            with open(path, "r", encoding="utf-8") as f:
                text = f.read().replace("\r\n", "\n")
            is_faq = os.path.basename(path).lower().startswith("faq")
            self.chunks.extend(self._chunk_faq(text) if is_faq else self._chunk_markdown(text))
        if not self.chunks:
            raise ValueError("Knowledge base kosong")

        docs = [Counter(tokenize(c)) for c in self.chunks]
        self.doc_tf = docs
        self.doc_len = [sum(d.values()) for d in docs]
        self.avg_len = sum(self.doc_len) / len(docs)
        df = Counter(term for d in docs for term in d)
        self.idf = {t: math.log(1 + (len(docs) - n + 0.5) / (n + 0.5)) for t, n in df.items()}

        grams = [list(characters(normalize_text(c))) for c in self.chunks]
        counts = Counter(term for row in grams for term in set(row))
        self.char_idf = {term: 1 + math.log((1 + len(grams)) / (1 + count))
                         for term, count in counts.items()}
        self.char_matrix = [tfidf(row, self.char_idf) for row in grams]

    def _bm25(self, terms, k1=1.5, b=0.75):
        """Dinormalisasi 0..1 terhadap skor maksimum teoritis query."""
        known = [t for t in set(terms)]
        max_idf = math.log(1 + (len(self.chunks) + 0.5) / 0.5)
        ceiling = sum(self.idf.get(t, max_idf) for t in known) * (k1 + 1) or 1.0
        scores = []
        for tf, length in zip(self.doc_tf, self.doc_len):
            s = sum(
                self.idf[t] * tf[t] * (k1 + 1) / (tf[t] + k1 * (1 - b + b * length / self.avg_len))
                for t in known if t in tf
            )
            scores.append(s / ceiling)
        return scores

    def retrieve(self, query, top_k=3):
        expanded = expand_query(query)
        bm25 = self._bm25(tokenize(expanded))
        vector = tfidf(characters(normalize_text(expanded)), self.char_idf)
        chars = [sum(row.get(t, 0) * weight for t, weight in vector.items()) for row in self.char_matrix]
        lexical = [0.6 * b + 0.4 * c for b, c in zip(bm25, chars)]
        items = [{"content": c, "score": float(score)} for c, score in zip(self.chunks, lexical)]
        return sorted(items, key=lambda x: x["score"], reverse=True)[:top_k]

    def get_context(self, query, top_k=3):
        results = self.retrieve(query, top_k)
        if not results or results[0]["score"] < settings.RAG_CONFIDENCE_THRESHOLD:
            return "", results
        best = results[0]["score"]
        kept = [r for r in results if r["score"] >= 0.45 * best]
        return "\n\n".join(r["content"] for r in kept), results
