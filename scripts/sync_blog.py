#!/usr/bin/env python3
"""블로그 새 글 목록(RSS/Atom)을 읽어 기술자료 페이지용 assets/data/blog.json 을 만듭니다.

- 네이버 블로그: https://rss.blog.naver.com/<아이디>.xml  (RSS 2.0)
- 구글 블로그(Blogger): https://<주소>.blogspot.com/feeds/posts/default  (Atom)
피드 목록과 가져올 카테고리는 FEEDS 에서 정합니다. 표준 라이브러리만 씁니다.

글 목록은 tech.html 의 <!-- BLOG:START --> ~ <!-- BLOG:END --> 사이에도 정적 HTML과
구조화 데이터(schema.org Blog/BlogPosting)로 넣습니다. 그래야 자바스크립트를 실행하지 않는
검색엔진·AI 검색도 글 제목·날짜·요약·원문 링크를 읽을 수 있습니다.
  python scripts/sync_blog.py            # 피드 읽기 + blog.json + tech.html 갱신
  python scripts/sync_blog.py --render   # 네트워크 없이 blog.json 으로 tech.html 만 갱신
"""
import html, json, os, re, sys, urllib.request
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
from datetime import datetime

# 2026-12-26: 네이버 블로그 연결을 해제했습니다. 다시 연결하려면 아래 목록에 피드를 넣으세요.
# 예) {"source": "네이버 블로그", "url": "https://rss.blog.naver.com/아이디.xml", "categories": ["점검사례"]}
FEEDS = []
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
OUT = os.path.join(ROOT, "assets", "data", "blog.json")
TECH = os.path.join(ROOT, "tech.html")
SITE = "https://dkleng.co.kr"
ORG = {"@type": "Organization", "name": "DKL", "url": SITE + "/",
       "logo": {"@type": "ImageObject", "url": SITE + "/assets/img/logo.png"}}
START, END = "<!-- BLOG:START -->", "<!-- BLOG:END -->"
LIMIT = 30

# 기술자료 폴더(사업영역). 글마다 하나의 폴더에 넣습니다. (폴더id, 이름)
AREAS = [("safety", "구조물 안전점검"), ("structure", "구조검토"), ("survey", "측량"), ("development", "개발행위")]
# 블로그 카테고리로 폴더를 정합니다. 구조물 안전점검 아래 하위 카테고리(법·지침·점검사례)도 안전점검 폴더.
CATEGORY_AREA = {"구조물 안전점검": "safety", "법": "safety", "지침": "safety", "점검사례": "safety", "국가설계기준(지반)": "structure", "설계기준": "structure", "설계사례": "structure", "국가설계기준(측량)": "survey", "측량기준": "survey", "측량사례": "survey", "개발행위사례": "development",
                 "안전진단전문기관": "safety", "시설물 법 및 지침": "safety",
                 "구조검토": "structure", "측량": "survey", "개발행위": "development"}
# 폴더 안에 항상 보여 줄 분류 칩(글이 없어도 표시).
SUBCATS = {"safety": ["법", "지침", "점검사례"], "structure": ["국가설계기준(지반)", "설계사례"],
           "survey": ["국가설계기준(측량)", "측량사례"], "development": ["법", "개발행위사례"]}
# 카테고리로 정해지지 않으면 제목 낱말로 정합니다(위에서부터 먼저 맞는 것). 그래도 없으면 구조물 안전점검.
AREA_KEYWORDS = [("development", ["개발행위", "토지형질", "형질변경"]),
                 ("survey", ["측량"]),
                 ("structure", ["구조검토", "구조계산"])]
ATOM = "{http://www.w3.org/2005/Atom}"


def clean(text, n=110):
    text = html.unescape(re.sub(r"<[^>]+>", " ", text or ""))
    text = re.sub(r"\s+", " ", text).strip()
    return text if len(text) <= n else text[: n - 1].rstrip() + "…"


def clean_link(url):
    url = (url or "").strip()
    if "blog.naver.com" in url:
        url = url.split("?")[0]
    return url


def parse(xml_bytes, feed):
    root = ET.fromstring(xml_bytes)
    want = set(feed.get("categories") or [])
    posts = []
    if root.tag == "rss":  # 네이버 등 RSS 2.0
        for it in root.iter("item"):
            cats = [c.text.strip() for c in it.findall("category") if c.text]
            if want and not (want & set(cats)):
                continue
            try:
                dt = parsedate_to_datetime(it.findtext("pubDate") or "")
            except (TypeError, ValueError):
                dt = None
            posts.append({"title": clean(it.findtext("title"), 80), "link": clean_link(it.findtext("link")),
                          "summary": clean(it.findtext("description")), "category": (cats[0] if cats else ""),
                          "date": dt.strftime("%Y.%m.%d") if dt else "", "sort": dt.isoformat() if dt else "",
                          "source": feed["source"]})
    elif root.tag == ATOM + "feed":  # Blogger 등 Atom
        for e in root.iter(ATOM + "entry"):
            cats = [c.get("term", "").strip() for c in e.findall(ATOM + "category")]
            if want and not (want & set(cats)):
                continue
            link = next((l.get("href") for l in e.findall(ATOM + "link") if l.get("rel") == "alternate"), "")
            raw = e.findtext(ATOM + "published") or e.findtext(ATOM + "updated") or ""
            try:
                dt = datetime.fromisoformat(raw.replace("Z", "+00:00"))
            except ValueError:
                dt = None
            body = e.findtext(ATOM + "summary") or e.findtext(ATOM + "content") or ""
            posts.append({"title": clean(e.findtext(ATOM + "title"), 80), "link": link, "summary": clean(body),
                          "category": next((c for c in cats if c in want), cats[0] if cats else ""),
                          "date": dt.strftime("%Y.%m.%d") if dt else "", "sort": dt.isoformat() if dt else "",
                          "source": feed["source"]})
    return [p for p in posts if p["title"] and p["link"].startswith("https://")]


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (blog-sync)"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def area_of(p):
    """글이 들어갈 기술자료 폴더 id."""
    if p.get("area") in dict(AREAS):
        return p["area"]
    if p.get("category") in CATEGORY_AREA:
        return CATEGORY_AREA[p["category"]]
    title = p.get("title") or ""
    for area, words in AREA_KEYWORDS:
        if any(w in title for w in words):
            return area
    return "safety"


def post_id(p):
    m = re.search(r"(\d{6,})/?$", p["link"]) or re.search(r"/([\w-]+?)(?:\.html)?/?$", p["link"])
    return "post-" + (m.group(1) if m else str(abs(hash(p["link"]))))


def render(posts):
    """tech.html 의 BLOG 구역에 넣을 정적 HTML(칩, 카드, JSON-LD)을 만듭니다."""
    e = lambda t: html.escape(t or "", quote=True)
    count = {a: 0 for a, _ in AREAS}
    for p in posts:
        count[area_of(p)] += 1
    folders = "".join(
        f'<button type="button" class="tech-folder{" is-on" if i == 0 else ""}" id="{a}" data-area="{a}" aria-pressed="{"true" if i == 0 else "false"}">'
        f'<span>{e(n)}</span><em>{count[a]}</em></button>' for i, (a, n) in enumerate(AREAS))
    names = {n for _, n in AREAS}
    cats = [(a, c) for a, cs in SUBCATS.items() for c in cs]
    for p in posts:
        c = p.get("category")
        if c and c not in names and c not in [x for _, x in cats]:
            cats.append((area_of(p), c))
    chips = "".join(
        f'<button type="button" class="tech-chip" data-area="{a}" data-cat="{e(c)}">{e(c)}</button>' for a, c in cats)
    cards = []
    for p in posts:
        meta = " · ".join(x for x in [p.get("source")] if x)
        date = f'<time datetime="{e(p["sort"][:10])}">{e(p["date"])}</time>' if p.get("sort") else e(p.get("date"))
        cards.append(
            f'<a class="tech-card" id="{post_id(p)}" data-area="{area_of(p)}" data-cat="{e(p.get("category"))}" '
            f'href="{e(p["link"])}" target="_blank" rel="noopener">'
            f'<span class="tc-cat">{e(p.get("category") or p.get("source"))}</span>'
            f'<h3>{e(p["title"])}</h3><p>{e(p.get("summary"))}</p>'
            f'<div class="tc-foot"><span class="tc-date">{date}{" · " + e(meta) if meta else ""}</span>'
            f'<span class="tc-more" aria-hidden="true">→</span></div></a>')
    ld = {"@context": "https://schema.org", "@type": "Blog", "@id": SITE + "/tech.html#blog",
          "name": "DKL 기술자료", "url": SITE + "/tech.html", "inLanguage": "ko-KR",
          "publisher": ORG, "blogPost": []}
    for p in posts:
        bp = {"@type": "BlogPosting", "headline": p["title"], "url": p["link"], "mainEntityOfPage": p["link"],
              "@id": SITE + "/tech.html#" + post_id(p), "inLanguage": "ko-KR", "author": ORG, "publisher": ORG}
        if p.get("summary"): bp["description"] = p["summary"]
        if p.get("sort"): bp["datePublished"] = p["sort"]
        bp["articleSection"] = dict(AREAS)[area_of(p)] + (" > " + p["category"] if p.get("category") else "")
        ld["blogPost"].append(bp)
    ld_json = json.dumps(ld, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    return (f'{START}\n<div class="tech-folders" role="group" aria-label="자료 폴더">{folders}</div>\n'
            f'<div class="tech-chips" role="group" aria-label="분류">{chips}</div>\n'
            f'<div class="tech-grid" data-static="1">{"".join(cards)}</div>\n'
            f'<p class="tech-empty" hidden>이 폴더의 자료는 준비 중입니다. 곧 정리해 올려 드리겠습니다.</p>\n'
            f'<script type="application/ld+json">{ld_json}</script>\n{END}')


def update_tech(posts, path=TECH):
    if not os.path.exists(path):
        return False
    page = open(path, encoding="utf-8").read()
    i, j = page.find(START), page.find(END)
    if i < 0 or j < i:
        print("[경고] tech.html 에 BLOG 표시가 없어 정적 목록을 넣지 못했습니다.", file=sys.stderr)
        return False
    new = page[:i] + render(posts) + page[j + len(END):]
    if new == page:
        return False
    open(path, "w", encoding="utf-8").write(new)
    print("tech.html 정적 목록 갱신")
    return True


def load_json():
    try:
        return json.load(open(OUT, encoding="utf-8"))
    except (OSError, ValueError):
        return []


def main():
    if "--render" in sys.argv:
        update_tech(load_json())
        return 0
    if not FEEDS:  # 연결된 블로그가 없으면 글 목록을 비웁니다.
        if load_json():
            open(OUT, "w", encoding="utf-8").write("[]\n")
            print("blog.json 비움")
        update_tech([])
        return 0
    posts, ok = [], 0
    for feed in FEEDS:
        try:
            posts += parse(fetch(feed["url"]), feed)
            ok += 1
        except Exception as ex:  # 한 블로그가 실패해도 나머지는 진행
            print(f"[경고] {feed['source']} 읽기 실패: {ex}", file=sys.stderr)
    if not ok:
        print("[오류] 읽은 피드가 없어 기존 파일을 그대로 둡니다.", file=sys.stderr)
        return 1
    seen, uniq = set(), []
    for p in sorted(posts, key=lambda p: p["sort"], reverse=True):
        if p["link"] not in seen:
            seen.add(p["link"]); uniq.append(p)
    for p in uniq:
        p["area"] = area_of(p)
    data = json.dumps(uniq[:LIMIT], ensure_ascii=False, indent=1) + "\n"
    old = open(OUT, encoding="utf-8").read() if os.path.exists(OUT) else ""
    if data != old:
        os.makedirs(os.path.dirname(OUT), exist_ok=True)
        open(OUT, "w", encoding="utf-8").write(data)
        print(f"blog.json 갱신: {len(uniq[:LIMIT])}건")
    else:
        print("변경 없음")
    update_tech(uniq[:LIMIT])
    return 0


if __name__ == "__main__":
    sys.exit(main())
