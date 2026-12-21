import importlib.util, os, unittest
spec = importlib.util.spec_from_file_location("sb", os.path.join(os.path.dirname(__file__), "..", "scripts", "sync_blog.py"))
sb = importlib.util.module_from_spec(spec); spec.loader.exec_module(sb)

NAVER = """<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>t</title>
<item><title><![CDATA[보강토 옹벽 정밀점검 사례]]></title><link><![CDATA[https://blog.naver.com/lsw1301/223000000001?fromRss=true&trackingCode=rss]]></link>
<description><![CDATA[<p>김해시 &amp; 옹벽 점검</p>]]></description><category><![CDATA[점검사례]]></category><pubDate>Tue, 10 Dec 2024 09:00:00 +0900</pubDate></item>
<item><title>일상 글</title><link>https://blog.naver.com/lsw1301/223000000002</link><description>x</description><category>일상</category><pubDate>Wed, 11 Dec 2024 09:00:00 +0900</pubDate></item>
</channel></rss>""".encode()

ATOM = """<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom"><entry><title>옹벽 균열 점검</title>
<link rel="alternate" href="https://dkl.blogspot.com/2024/12/a.html"/><published>2024-12-12T10:00:00.000+09:00</published>
<category term="옹벽"/><summary>요약 &lt;b&gt;글&lt;/b&gt;</summary></entry>
<entry><title>다른 글</title><link rel="alternate" href="https://dkl.blogspot.com/b.html"/><published>2024-12-13T10:00:00Z</published><category term="여행"/></entry></feed>""".encode()

class T(unittest.TestCase):
    def test_naver_filters_category_and_cleans(self):
        p = sb.parse(NAVER, {"source": "n", "categories": ["안전진단전문기관", "점검사례"]})
        self.assertEqual(len(p), 1)
        self.assertEqual(p[0]["link"], "https://blog.naver.com/lsw1301/223000000001")
        self.assertEqual(p[0]["summary"], "김해시 & 옹벽 점검")
        self.assertEqual(p[0]["date"], "2024.12.10")
        self.assertEqual(p[0]["category"], "점검사례")

    def test_atom(self):
        p = sb.parse(ATOM, {"source": "g", "categories": ["옹벽"]})
        self.assertEqual([x["title"] for x in p], ["옹벽 균열 점검"])
        self.assertEqual(p[0]["date"], "2024.12.12")
        self.assertEqual(p[0]["summary"], "요약 글")

    def test_no_filter_takes_all(self):
        self.assertEqual(len(sb.parse(NAVER, {"source": "n", "categories": []})), 2)

    def test_render_static_html_and_jsonld(self):
        import json, re, tempfile
        posts = sb.parse(NAVER, {"source": "네이버 블로그", "categories": ["점검사례"]})
        posts[0]["title"] = "옹벽 <점검> & 사례"
        out = sb.render(posts)
        self.assertIn('id="post-223000000001"', out)
        self.assertIn('href="https://blog.naver.com/lsw1301/223000000001"', out)
        self.assertIn('<time datetime="2024-12-10">2024.12.10</time>', out)
        self.assertIn("옹벽 &lt;점검&gt; &amp; 사례", out)
        ld = json.loads(re.search(r'application/ld\+json">(.*?)</script>', out, re.S).group(1))
        self.assertEqual(ld["@type"], "Blog")
        self.assertEqual(ld["blogPost"][0]["@type"], "BlogPosting")
        self.assertEqual(ld["blogPost"][0]["datePublished"], "2024-12-10T09:00:00+09:00")
        with tempfile.NamedTemporaryFile("w+", suffix=".html", delete=False, encoding="utf-8") as f:
            f.write("<main>앞 " + sb.START + "옛 목록" + sb.END + " 뒤</main>")
        self.assertTrue(sb.update_tech(posts, f.name))
        page = open(f.name, encoding="utf-8").read()
        self.assertTrue(page.startswith("<main>앞 ") and page.endswith(" 뒤</main>"))
        self.assertNotIn("옛 목록", page)
        self.assertFalse(sb.update_tech(posts, f.name))  # 두 번째는 변경 없음
        os.remove(f.name)

    def test_area_folders(self):
        self.assertEqual(sb.area_of({"title": "옹벽 점검", "category": "점검사례"}), "safety")
        self.assertEqual(sb.area_of({"title": "개발행위허가 절차 정리", "category": "기타"}), "development")
        self.assertEqual(sb.area_of({"title": "현황 측량이란", "category": ""}), "survey")
        self.assertEqual(sb.area_of({"title": "옹벽 구조검토 사례", "category": "점검사례"}), "safety")  # 카테고리 우선
        self.assertEqual(sb.area_of({"title": "옹벽 구조검토 사례", "category": "기타"}), "structure")
        self.assertEqual(sb.area_of({"title": "x", "category": "법"}), "safety")
        self.assertEqual(sb.area_of({"title": "x", "category": "측량"}), "survey")
        self.assertEqual(sb.area_of({"title": "x", "category": "점검사례", "area": "survey"}), "survey")
        out = sb.render([{"title": "옹벽", "link": "https://blog.naver.com/lsw1301/223000000009", "category": "점검사례"}])
        for a, n in sb.AREAS:
            self.assertIn(f'data-area="{a}"', out)
            self.assertIn(n, out)
        self.assertIn('class="tech-empty" hidden', out)
        self.assertIn('data-area="safety" data-cat="법"', sb.render([]))  # 글이 없어도 폴더·분류 표시

if __name__ == "__main__":
    unittest.main()
