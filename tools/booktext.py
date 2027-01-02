# -*- coding: utf-8 -*-
"""
بيبني booktext.json: نص كل صفحة من كتب الإصدارات، عشان البحث يلاقي الكلمة جوه الكتاب.
الصفحات اللي متصوّرة (ملهاش نص) بتتقرا بـ OCR، ونتايجها بتتخزن في tools/ocr/<رقم الكتاب>/<صفحة>.txt
التشغيل: python3 tools/booktext.py
"""
import json, os, re, sys, subprocess, unicodedata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pymupdf
from textextract import fontmaps, trust_maps, page_text

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OCR = os.path.join(HERE, "tools", "ocr")
SHAPE = str.maketrans({"ھ": "ه", "ی": "ي", "ک": "ك", "\u200c": "", "\u200f": "", "\u200e": "", "\ufeff": ""})

def shape(t):
    t = t.translate(SHAPE)
    t = re.sub(r"ا(أ|إ|آ)ل\1", lambda m: "ا" + m.group(1) + "ل", t)
    t = re.sub(r"(^|\s)اا(ل)", r"\1ا\2", t)
    t = re.sub(r"[ \t]{2,}", " ", t)
    t = re.sub(r"\n{2,}", "\n", t)
    t = re.sub(r"^\s*\d{1,3}\s*$", "", t, flags=re.M)
    return t.strip()

def ocr_page(path, i):
    png = "/tmp/_ocr_%d.png" % os.getpid()
    doc = pymupdf.open(path)
    doc[i].get_pixmap(dpi=200).save(png)
    r = subprocess.run(["tesseract", png, "stdout", "-l", "ara", "--psm", "6"],
                       capture_output=True, text=True,
                       env=dict(os.environ, TESSDATA_PREFIX=os.environ.get("TESSDATA_PREFIX", "/tmp/tessfast")))
    os.remove(png)
    return r.stdout

def main():
    items = json.load(open(os.path.join(HERE, "publications.json")))["items"]
    out = {}
    for it in items:
        f = it["file"]
        num = os.path.basename(f).replace("pdf-", "").replace(".pdf", "")
        path = os.path.join(HERE, f)
        if not os.path.exists(path):
            continue
        doc = pymupdf.open(path)
        maps, trust = fontmaps(doc), trust_maps(doc, fontmaps(doc))
        pages, from_ocr = [], []
        for i in range(len(doc)):
            t = shape(page_text(doc[i], maps, trust))
            ocr = False
            if len(t) < 30:
                f2 = os.path.join(OCR, num, "%03d.txt" % (i + 1))
                if os.path.exists(f2):
                    t = shape(open(f2).read())
                else:
                    os.makedirs(os.path.dirname(f2), exist_ok=True)
                    t = shape(ocr_page(path, i))
                    open(f2, "w").write(t)
                ocr = True
            pages.append(t)
            from_ocr.append(ocr)
        out[num] = {"t": it["title"], "p": pages, "_ocr": from_ocr}
    # صفحات الكتب المصوّرة اللي الـOCR طلّع منها كلام مش مفهوم بتتشال من البحث،
    # لأن بعض الكتب صور لملاحظات مكتوبة بإيد، والـOCR بيطلّع منها حروف مبعترة.
    import collections
    def nz(t):
        t = re.sub(r"[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]", "", t)
        t = re.sub(r"[\u0623\u0625\u0622\u0671]", "\u0627", t)
        t = re.sub(r"[\u0649\u064A]", "\u064A", t).replace("\u0629", "\u0647")
        t = re.sub(r"[^\u0621-\u064A\s]", " ", t)
        return re.sub(r"\s+", " ", t).strip()
    vocab = collections.Counter()
    for num, b in out.items():
        for i, p in enumerate(b["p"]):
            if b["_ocr"][i]:
                continue
            for w in nz(p).split():
                if len(w) >= 3:
                    vocab[w] += 1
    for num, b in out.items():
        for i, p in enumerate(b["p"]):
            if not b["_ocr"][i] or not p:
                continue
            ws = [w for w in nz(p).split() if len(w) >= 3]
            if not ws:
                b["p"][i] = ""
                continue
            hit = sum(1 for w in ws if w in vocab)
            if hit / len(ws) < 0.35:
                b["p"][i] = ""
        del b["_ocr"]
    s = json.dumps({"v": 1, "books": out}, ensure_ascii=False, separators=(",", ":"))
    open(os.path.join(HERE, "booktext.json"), "w").write(s)
    print("books", len(out), "bytes", len(s.encode()))

if __name__ == "__main__":
    main()
