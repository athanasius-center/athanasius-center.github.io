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
        pages = []
        for i in range(len(doc)):
            t = shape(page_text(doc[i], maps, trust))
            if len(t) < 30:
                f2 = os.path.join(OCR, num, "%03d.txt" % (i + 1))
                if os.path.exists(f2):
                    t = shape(open(f2).read())
                else:
                    os.makedirs(os.path.dirname(f2), exist_ok=True)
                    t = shape(ocr_page(path, i))
                    open(f2, "w").write(t)
            pages.append(t)
        out[num] = {"t": it["title"], "p": pages}
    s = json.dumps({"v": 1, "books": out}, ensure_ascii=False, separators=(",", ":"))
    open(os.path.join(HERE, "booktext.json"), "w").write(s)
    print("books", len(out), "bytes", len(s.encode()))

if __name__ == "__main__":
    main()
