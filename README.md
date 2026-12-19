# (주)디케이엘 새 홈페이지

구조검토 · 개발행위 · 측량 세 사업분야 중심의 회사 홈페이지입니다. 빌드 과정 없는 HTML/CSS/JS 정적 사이트이며 GitHub Pages로 배포합니다.

## 페이지
| 파일 | 내용 |
|---|---|
| index.html | 홈 (사업분야 3개 카드, 강점, 절차, 최근 실적) |
| structure.html | 구조검토 |
| development.html | 개발행위허가 |
| survey.html | 측량 |
| about.html | 회사소개 (인사말, 자격·등록, 보유장비) |
| projects.html | 수행실적 (분야별 보기) |
| contact.html | 고객문의 · 오시는 길 |

## 자주 고치는 곳
- 사업영역 상세 페이지 이미지: `assets/img/biz/` 의 `<분야>-visual.jpg`(상단 배너), `-intro.jpg`(대표 이미지), `-item1~3.jpg`(주요 분야)를 **같은 파일 이름으로** 바꿔 넣기. 분야 이름: safety(옹벽 안전점검), structure(구조검토), development(개발행위), survey(측량)
- 메인 배경 영상: `assets/video/hero.mp4` 파일을 넣으면 자동으로 재생됩니다 (없으면 배경 사진 표시). 용량은 10MB 이하 권장
- 상단 메뉴·전체메뉴: 모든 페이지 상단 `<header>`와 `#fullMenu` 블록
- 수행실적 추가: `assets/js/main.js` 맨 위 `PROJECTS` 목록에 한 줄 추가 (홈과 수행실적 페이지에 함께 반영)
- 색상·글꼴: `assets/css/style.css` 맨 위 `:root`
- 문의 접수: `assets/js/contact.js` (기존 dkleng.co.kr 과 같은 Google Apps Script 접수 시스템 사용)

## 미리보기
폴더에서 `python3 -m http.server` 실행 후 http://localhost:8000 접속

## 검색 노출(SEO)

`python3 scripts/add_seo.py` 를 저장소 루트에서 실행하면 모든 페이지에 Open Graph·트위터 카드·JSON-LD 구조화 데이터를 넣고 `sitemap.xml` 의 lastmod 를 갱신합니다. 여러 번 실행해도 결과가 같으며, build.py 로 페이지를 다시 만든 뒤에도 한 번 실행해 주세요. 회사 이메일은 넣지 않습니다.
