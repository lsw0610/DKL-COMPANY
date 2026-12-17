#!/usr/bin/env python3
"""블로그 새 글 목록(RSS/Atom)을 읽어 기술자료 페이지용 assets/data/blog.json 을 만듭니다.

- 네이버 블로그: https://rss.blog.naver.com/<아이디>.xml  (RSS 2.0)
- 구글 블로그(Blogger): https://<주소>.blogspot.com/feeds/posts/default  (Atom)
피드 목록과 가져올 카테고리는 FEEDS 에서 정합니다. 표준 라이브러리만 씁니다.
"""
import html, json, os, re, sys, urllib.request
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
from datetime import datetime

FEEDS = [
    {"source": "네이버 블로그", "url": "https://rss.blog.naver.com/lsw1301.xml",
     # 이 카테고리(하위 카테고리 포함)의 글만 가져옵니다.
     "categories": ["안전진단전문기관", "시설물 법 및 지침", "점검사례", "기타"]},
    # 구글 블로그를 추가하려면 아래 형식으로 넣으세요. categories 가 비어 있으면 모든 글을 가져옵니다.
    # {"source": "구글 블로그", "url": "https://주소.blogspot.com/feeds/posts/default", "categories": ["옹벽"]},
]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "data", "blog.json")
LIMIT = 30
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


def main():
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
    data = json.dumps(uniq[:LIMIT], ensure_ascii=False, indent=1) + "\n"
    old = open(OUT, encoding="utf-8").read() if os.path.exists(OUT) else ""
    if data != old:
        os.makedirs(os.path.dirname(OUT), exist_ok=True)
        open(OUT, "w", encoding="utf-8").write(data)
        print(f"blog.json 갱신: {len(uniq[:LIMIT])}건")
    else:
        print("변경 없음")
    return 0


if __name__ == "__main__":
    sys.exit(main())
