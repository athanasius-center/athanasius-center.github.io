import pymupdf, io, unicodedata, re, collections
from fontTools.ttLib import TTFont

def norm_name(n):
    n = re.sub(r"^[A-Z]{6}\+", "", n or "")
    return n.lower()[:24]

def fontmaps(doc):
    maps = {}; seen = set()
    for pno in range(len(doc)):
        for xref, ext, typ, base, name, enc in doc.get_page_fonts(pno):
            if xref in seen: continue
            seen.add(xref)
            key = norm_name(base)
            try:
                buf = doc.extract_font(xref)[3]
                if not buf: maps.setdefault(key, {}); continue
                f = TTFont(io.BytesIO(buf), lazy=True)
                best = f["cmap"].getBestCmap() if "cmap" in f else None
            except Exception:
                maps.setdefault(key, {}); continue
            g2u = {}
            if best:
                for cp, gn in best.items():
                    try: gid = f.getGlyphID(gn)
                    except Exception: continue
                    if gid and gid not in g2u: g2u[gid] = cp
            maps.setdefault(key, {}).update(g2u)
    return maps

def collect(page):
    out = []
    for span in page.get_texttrace():
        if span.get("type") != 0: continue
        key = norm_name(span.get("font"))
        size = span.get("size") or 10
        for ch in span["chars"]:
            u, gid = ch[0], ch[1]
            x0, y0, x1, y1 = ch[3]
            out.append((key, u, gid, (y0 + y1) / 2, x0, x1, size))
    return out

def trust_maps(doc, maps):
    agree = collections.Counter(); total = collections.Counter()
    for pno in range(min(len(doc), 6)):
        for key, u, gid, y, x0, x1, size in collect(doc[pno]):
            m = maps.get(key) or {}
            if gid in m:
                total[key] += 1
                if unicodedata.normalize("NFKC", chr(m[gid])) == unicodedata.normalize("NFKC", chr(u)):
                    agree[key] += 1
    return {k: (t > 0 and agree[k] / t >= 0.7) for k, t in total.items()}

LTR_RE = re.compile(r"[A-Za-z0-9\u0660-\u0669][A-Za-z0-9\u0660-\u0669:.,/%+\-\u066B\u066C]*")

def page_text(page, maps, trust):
    chars = collect(page)
    if not chars: return ""
    lines = collections.defaultdict(list)
    for key, u, gid, y, x0, x1, size in chars:
        m = maps.get(key, {})
        if trust.get(key):
            s = unicodedata.normalize("NFKC", chr(u)) if u and u > 0 else ""
        elif gid in m:
            s = unicodedata.normalize("NFKC", chr(m[gid]))
        elif not m and u and u > 0:
            s = unicodedata.normalize("NFKC", chr(u))
        else:
            s = ""
        lines[round(y / 8)].append((x0, x1, size, s))
    out = []
    for k in sorted(lines):
        row = sorted(lines[k], key=lambda t: -t[0])
        buf = []
        prev = None
        for x0, x1, size, s in row:
            if prev is not None and s and buf:
                gap = prev[0] - x1
                if gap > 0.22 * max(size, 1):
                    buf.append(" ")
            buf.append(s)
            prev = (x0, x1)
        line = "".join(buf)
        line = LTR_RE.sub(lambda m: m.group(0)[::-1], line)
        out.append(line)
    return "\n".join(out)
