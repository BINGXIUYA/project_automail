# Excel Email Sender

엑셀 파일을 업로드하면 각 행의 정보를 사용해 EmailJS를 통해 자동으로 이메일을 발송하는 **프론트엔드 전용** 웹 애플리케이션입니다.  
GitHub Pages와 같은 **정적 호스팅 환경에서 그대로 동작**하도록 설계되었습니다.

---

## 1. 프로젝트 구조

- `index.html`  
- `style.css`  
- `script.js`  
- `README.md`

로컬에서 테스트하려면 이 네 개의 파일을 같은 폴더에 두고 `index.html`을 브라우저에서 열면 됩니다.

---

## 2. EmailJS 설정 방법

이 프로젝트는 백엔드 서버 없이 EmailJS 브라우저 SDK를 사용하여 이메일을 발송합니다.

### 2-1. EmailJS 계정 생성

1. 브라우저에서 EmailJS 웹사이트에 접속합니다:  
   [EmailJS 공식 사이트](https://www.emailjs.com/)
2. 회원가입 후 로그인합니다.

### 2-2. 이메일 서비스(Service) 생성

1. EmailJS 대시보드에서 **Email Services** 메뉴로 이동합니다.
2. **Add new service** 또는 유사한 버튼을 클릭합니다.
3. Gmail, Outlook 등 원하는 메일 서비스를 연결합니다.
4. 생성된 서비스의 **Service ID**를 확인해 둡니다. (예: `service_xxxxxx`)

### 2-3. 이메일 템플릿(Template) 생성

1. EmailJS 대시보드에서 **Email Templates** 메뉴로 이동합니다.
2. **Create New Template** 버튼을 클릭합니다.
3. 템플릿 본문에 다음과 같이 변수를 사용합니다 (예시):

   - To: `{{to_email}}`
   - Name: `{{name}}`
   - Message: `{{message}}`

4. 템플릿을 저장하고, 상단 또는 상세 화면에서 **Template ID**를 확인합니다. (예: `template_xxxxxx`)

### 2-4. Public Key 확인

1. EmailJS 대시보드에서 **Account** 또는 **API Keys** 메뉴로 이동합니다.
2. **Public Key**(이전 `User ID`) 값을 복사합니다. (예: `Bxxxxxxxxxxxx`)

---

## 3. script.js 설정 (키 교체)

`script.js`의 상단에는 다음과 같은 설정 섹션이 있습니다.

```javascript
// CONFIGURATION
// 아래 값을 EmailJS 대시보드에서 발급받은 값으로 교체하세요.
const SERVICE_ID = "YOUR_SERVICE_ID";
const TEMPLATE_ID = "YOUR_TEMPLATE_ID";
const PUBLIC_KEY = "YOUR_PUBLIC_KEY";

// EmailJS 초기화
if (typeof emailjs !== "undefined") {
  emailjs.init(PUBLIC_KEY);
}
```

위에서 준비한 값으로 각각 교체해 주세요.

- `SERVICE_ID` → EmailJS 서비스 ID
- `TEMPLATE_ID` → EmailJS 이메일 템플릿 ID
- `PUBLIC_KEY` → EmailJS Public Key

저장 후, 브라우저에서 `index.html`을 새로고침하면 바로 동작합니다.

---

## 4. 엑셀 파일 형식

업로드할 엑셀 파일은 **첫 번째 시트**만 사용되며, 다음과 같은 컬럼이 필수입니다.

- `email`
- `name`
- `message`

예시:

| email             | name | message |
| ----------------- | ---- | ------- |
| test@gmail.com    | Kim  | Hello   |
| user@gmail.com    | Lee  | Hi      |

### 주의 사항

- 컬럼 이름은 **소문자**로 정확히 `email`, `name`, `message` 이어야 합니다.
- 공백이나 다른 문자(`Email`, `이메일` 등)를 사용하면 오류가 발생합니다.
- 필수 컬럼이 하나라도 없으면 화면에 **필수 컬럼 누락 오류**가 표시됩니다.

---

## 5. 사용 방법

1. 브라우저에서 `index.html`을 엽니다. (GitHub Pages에 배포한 URL이어도 동일)
2. 페이지 상단에 **"Excel Email Sender"** 제목이 보입니다.
3. `Excel 파일 업로드 (.xlsx)` 영역에서 엑셀 파일을 선택합니다.
4. 파일 형식이 올바르면 로그 영역에:

   - `Uploading file...`
   - `10 emails detected`

   와 같은 메시지가 출력됩니다.

5. **Send Emails** 버튼이 활성화되면 클릭합니다.
6. 진행 로그 영역에서 실시간으로 상태를 확인할 수 있습니다.

   - `Sending email to test@gmail.com`
   - `test@gmail.com → 발송되었습니다`
   - `user@gmail.com → 발송되었습니다`

7. 모든 메일 발송이 끝나면

   - `완료: 총 N건 중 성공 X건, 실패 Y건`

   이라는 요약 로그가 표시됩니다.

---

## 6. 오류 처리

애플리케이션은 다음과 같은 오류 상황을 처리합니다.

- **파일 미선택**  
  - 파일 없이 "Send Emails" 버튼을 누르면 경고창 및 로그 메시지가 출력됩니다.

- **엑셀 형식 오류**  
  - 엑셀에 데이터가 없거나, 첫 번째 시트가 비어 있는 경우
  - 필수 컬럼(`email`, `name`, `message`)이 누락된 경우

- **EmailJS 설정 오류**
  - `SERVICE_ID`, `TEMPLATE_ID`, `PUBLIC_KEY`를 기본값 그대로 두었을 때
  - 화면에 "EmailJS 설정이 완료되지 않았습니다" 로그와 함께 알림창이 표시됩니다.

- **EmailJS API 에러**
  - 각 행에 대해 이메일 발송 실패 시:
    - `해당 이메일 → 발송 실패 (에러 메시지)` 형식으로 로그에 표시됩니다.

---

## 7. GitHub Pages 배포 방법

이 프로젝트는 **순수 프론트엔드**로 구성되어 있어 GitHub Pages에 바로 배포할 수 있습니다.

### 7-1. 리포지토리 생성 및 파일 업로드

1. GitHub에서 새 리포지토리를 생성합니다. (공개 저장소 권장)
2. 이 프로젝트의 파일:
   - `index.html`
   - `style.css`
   - `script.js`
   - `README.md`
   를 리포지토리에 업로드/커밋합니다.

### 7-2. GitHub Pages 설정

1. GitHub 리포지토리의 **Settings** 탭으로 이동합니다.
2. 좌측 메뉴에서 **Pages** 항목을 선택합니다.
3. **Source** 섹션에서:
   - 브랜치: `main` (또는 `master`)
   - 폴더: `/ (root)`
   로 설정한 뒤 **Save**를 클릭합니다.
4. 잠시 후 상단에 배포된 사이트 URL이 표시됩니다. (예: `https://username.github.io/repository-name/`)

해당 URL을 열면 바로 **Excel Email Sender** 페이지가 표시되고, EmailJS 키를 올바르게 설정했다면 즉시 사용 가능합니다.

---

## 8. 보안 관련 참고 사항

- 이 프로젝트는 **Public Key**만 사용하며, EmailJS의 클라이언트용 SDK를 이용합니다.
- 비밀번호나 민감한 정보는 엑셀에 넣지 않는 것을 권장합니다.
- GitHub Pages에 올리면 **누구나 페이지를 열어 사용할 수 있으므로**, 필요하다면:
  - 비공개 리포지토리에서만 사용하거나
  - 인증이 필요한 별도의 환경에서 호스팅하는 것을 고려하세요.

---

## 9. 커스터마이징 힌트

- **이메일 내용 변경**:  
  EmailJS 템플릿에서 본문 HTML을 수정해, `{{name}}`, `{{message}}` 등을 적절히 배치할 수 있습니다.

- **추가 컬럼 사용**:  
  엑셀에 더 많은 컬럼을 추가하고 싶다면:
  1. EmailJS 템플릿에 새로운 변수(예: `{{company}}`)를 추가합니다.
  2. 엑셀에 `company` 컬럼을 추가합니다.
  3. `script.js`의 `templateParams`에 `company: row.company`와 같이 필드를 추가합니다.

설정 변경만으로 쉽게 확장할 수 있도록 구성되어 있습니다.

