"""검색엔진·AI 검색용 메타 정보를 모든 페이지에 넣는다 (여러 번 실행해도 결과가 같다).

사용법: python3 scripts/add_seo.py   (저장소 루트에서)
build.py로 페이지를 다시 만든 뒤에도 이 스크립트를 한 번 더 실행하면 된다.

- og:site_name, og:image, twitter 카드
- JSON-LD 구조화 데이터 (회사 정보, 웹페이지, 사업영역 서비스, 이동 경로)
- sitemap.xml 의 lastmod 갱신
회사 이메일은 넣지 않는다.
"""
import datetime
import html
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://dkleng.co.kr"
ORG_ID = SITE + "/#organization"
OG_IMAGE = SITE + "/assets/video/hero-poster.jpg"

# 파일명: (이동 경로 이름, 서비스 이름 또는 None)
PAGES = {
    "index.html": ("홈", None),
    "business.html": ("사업영역", None),
    "safety.html": ("구조물 안전점검", "구조물 안전점검"),
    "structure.html": ("구조검토", "구조검토"),
    "survey.html": ("측량", "측량"),
    "development.html": ("개발행위", "개발행위허가 검토"),
    "projects.html": ("구조물 안전점검 수행실적", None),
    "tech.html": ("기술자료", None),
    "contact.html": ("고객문의", None),
    "about.html": ("회사소개", None),
}

AREA = [
    {"@type": "City", "name": "부산광역시"},
    {"@type": "City", "name": "울산광역시"},
    {"@type": "AdministrativeArea", "name": "경상남도"},
]

ORG = {
    "@type": "ProfessionalService",
    "@id": ORG_ID,
    "name": "주식회사 디케이엘",
    "alternateName": ["(주)디케이엘", "디케이엘", "DKL Engineering & Consultant"],
    "url": SITE + "/",
    "logo": SITE + "/assets/img/logo.png",
    "image": OG_IMAGE,
    "description": "경상남도 김해의 토목 엔지니어링 회사. 옹벽·교량·터널 등 구조물 안전점검, 구조검토, 측량, 개발행위허가 검토를 수행합니다.",
    "telephone": "+82-55-321-4644",
    "faxNumber": "+82-55-901-0399",
    "address": {
        "@type": "PostalAddress",
        "streetAddress": "인제로 143번지, 2층",
        "addressLocality": "김해시",
        "addressRegion": "경상남도",
        "addressCountry": "KR",
    },
    "areaServed": AREA,
    "knowsAbout": ["옹벽 안전점검", "보강토 옹벽", "석축·사면", "교량 및 터널 안전점검",
                   "구조검토", "측량", "개발행위허가"],
    "sameAs": ["https://blog.naver.com/lsw1301"],
}

START, END = "<!-- seo:start -->", "<!-- seo:end -->"


def meta(html_text, name, attr="name"):
    m = re.search(r'<meta %s="%s" content="([^"]*)"' % (attr, re.escape(name)), html_text)
    return html.unescape(m.group(1)) if m else ""


def build_block(fname, text):
    title = html.unescape(re.search(r"<title>([^<]*)</title>", text).group(1))
    desc = meta(text, "description")
    url = SITE + "/" + ("" if fname == "index.html" else fname)
    crumb, service = PAGES[fname]

    graph = [ORG]
    if fname == "index.html":
        graph.append({"@type": "WebSite", "@id": SITE + "/#website", "url": SITE + "/",
                      "name": "주식회사 디케이엘", "inLanguage": "ko-KR", "publisher": {"@id": ORG_ID}})
    page = {"@type": "AboutPage" if fname == "about.html" else
                     "ContactPage" if fname == "contact.html" else "WebPage",
            "@id": url + "#webpage", "url": url, "name": title, "description": desc,
            "inLanguage": "ko-KR", "isPartOf": {"@id": SITE + "/#website"},
            "about": {"@id": ORG_ID}}
    if fname != "index.html":
        items = [{"@type": "ListItem", "position": 1, "name": "홈", "item": SITE + "/"}]
        if service:
            items.append({"@type": "ListItem", "position": 2, "name": "사업영역",
                          "item": SITE + "/business.html"})
        items.append({"@type": "ListItem", "position": len(items) + 1, "name": crumb, "item": url})
        page["breadcrumb"] = {"@type": "BreadcrumbList", "itemListElement": items}
    graph.append(page)
    if service:
        graph.append({"@type": "Service", "@id": url + "#service", "name": service,
                      "serviceType": service, "description": desc, "url": url,
                      "provider": {"@id": ORG_ID}, "areaServed": AREA})

    ld = json.dumps({"@context": "https://schema.org", "@graph": graph},
                    ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    e = lambda s: html.escape(s, quote=True)
    return "\n".join([
        START,
        '<meta property="og:site_name" content="주식회사 디케이엘">',
        f'<meta property="og:image" content="{OG_IMAGE}"><meta property="og:image:width" content="1280"><meta property="og:image:height" content="720">',
        f'<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{e(title)}"><meta name="twitter:description" content="{e(desc)}"><meta name="twitter:image" content="{OG_IMAGE}">',
        f'<script type="application/ld+json">{ld}</script>',
        END,
    ])


def main():
    for fname in PAGES:
        path = os.path.join(ROOT, fname)
        with open(path, encoding="utf-8") as f:
            text = f.read()
        text = re.sub(re.escape(START) + r".*?" + re.escape(END) + r"\n?", "", text, flags=re.S)
        block = build_block(fname, text)
        anchor = re.search(r'<link rel="icon"', text)
        text = text[:anchor.start()] + block + "\n" + text[anchor.start():]
        with open(path, "w", encoding="utf-8") as f:
            f.write(text)

    today = datetime.date.today().isoformat()
    urls = "\n".join(
        f"  <url><loc>{SITE}/{'' if p == 'index.html' else p}</loc><lastmod>{today}</lastmod></url>"
        for p in PAGES)
    with open(os.path.join(ROOT, "sitemap.xml"), "w", encoding="utf-8") as f:
        f.write('<?xml version="1.0" encoding="UTF-8"?>\n'
                '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
                f"{urls}\n</urlset>\n")


if __name__ == "__main__":
    main()
