/**
 * 방문자 집계 Apps Script 의 '유입경로' 기능 (참고 코드)
 *
 * 적용 방법
 *  1. 구글 시트(방문자 집계 시트) 첫 행 제목에 '유입경로' 열을 추가합니다.
 *     위치는 어디든 상관없습니다. 이 코드는 제목 이름으로 열을 찾습니다.
 *  2. 방문자 집계 Apps Script 프로젝트에 이 파일 내용을 붙여넣습니다.
 *     (함수 이름이 겹치면 기존 것과 맞춰 주세요. 이 파일은 저장소 밖의 라이브 스크립트를 대신하지 않습니다.)
 *  3. 방문 1건을 시트 행에 기록하는 부분(기존 doPost 안)에서 아래 한 줄을 호출합니다.
 *       writeVisitorSource_(sheet, rowNumber, e.parameter.source);
 *     rowNumber 는 그 방문으로 새로 기록한 행 번호입니다. 중복 방문으로 행을 새로 만들지 않은 경우에는 호출하지 않습니다.
 *  4. 배포를 '새 버전'으로 다시 해야 웹사이트가 새 필드를 받습니다.
 *
 * 입력 값 형식 예: 'instagram / social / winter', 'google.com', 'direct'
 * 개인정보: 전체 주소나 쿼리 문자열은 저장하지 않습니다. 정리된 짧은 텍스트만 씁니다.
 */

var SOURCE_HEADER_ = '유입경로';

/** 입력값에서 허용 문자만 남기고 60자로 줄입니다. */
function sanitizeSource_(value) {
  return String(value || '')
    .replace(/[^\p{L}\p{N} ._+\-\/]/gu, '')   // 허용 문자: 글자, 숫자, 공백, . _ + - /
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60) || 'direct';
}

/** '유입경로' 제목이 있는 열 번호(1부터)를 돌려줍니다. 없으면 맨 끝에 제목을 만듭니다. */
function getSourceColumn_(sheet) {
  var lastCol = sheet.getLastColumn();
  var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  for (var i = 0; i < headers.length; i++) {
    if (String(headers[i]).trim() === SOURCE_HEADER_) return i + 1;
  }
  sheet.getRange(1, lastCol + 1).setValue(SOURCE_HEADER_);
  return lastCol + 1;
}

/** 방문 행에 유입경로를 기록합니다. */
function writeVisitorSource_(sheet, row, rawSource) {
  var col = getSourceColumn_(sheet);
  sheet.getRange(row, col).setValue(sanitizeSource_(rawSource));
}
