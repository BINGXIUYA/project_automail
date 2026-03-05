// CONFIGURATION
// 아래 값을 EmailJS 대시보드에서 발급받은 값으로 교체하세요.
const SERVICE_ID = "YOUR_SERVICE_ID";
const TEMPLATE_ID = "YOUR_TEMPLATE_ID";
const PUBLIC_KEY = "YOUR_PUBLIC_KEY";

// EmailJS 초기화
if (typeof emailjs !== "undefined") {
  emailjs.init(PUBLIC_KEY);
}

// 상태를 관리하기 위한 전역 변수
let parsedRows = [];
let totalCount = 0;
let successCount = 0;
let failureCount = 0;
let isSending = false;

// DOM 요소 참조
const fileInput = document.getElementById("excelFile");
const sendButton = document.getElementById("sendButton");
const logContainer = document.getElementById("log");
const statusCount = document.getElementById("statusCount");
const statusDetail = document.getElementById("statusDetail");

function resetState() {
  parsedRows = [];
  totalCount = 0;
  successCount = 0;
  failureCount = 0;
  isSending = false;
  updateStatus();
}

function appendLog(message, type = "info") {
  const line = document.createElement("div");
  line.className = `log-line ${type}`;
  line.textContent = message;
  logContainer.appendChild(line);
  logContainer.scrollTop = logContainer.scrollHeight;
}

function updateStatus(currentIndex = 0) {
  statusCount.textContent = `${currentIndex} / ${totalCount}`;

  if (totalCount === 0) {
    statusDetail.textContent = "파일을 업로드해 주세요.";
    return;
  }

  statusDetail.textContent = `성공: ${successCount} / 실패: ${failureCount}`;
}

function validateColumns(rows) {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error("엑셀에 데이터가 없습니다.");
  }

  const requiredColumns = ["email", "name", "message"];
  const firstRow = rows[0];
  const columns = Object.keys(firstRow || {});

  const missing = requiredColumns.filter((col) => !columns.includes(col));
  if (missing.length > 0) {
    throw new Error(`필수 컬럼이 누락되었습니다: ${missing.join(", ")}`);
  }
}

function parseExcelFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        appendLog("Uploading file...", "info");
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: "array" });

        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const rows = XLSX.utils.sheet_to_json(worksheet, { defval: "" });

        validateColumns(rows);

        resolve(rows);
      } catch (error) {
        reject(error);
      }
    };

    reader.onerror = () => {
      reject(new Error("파일을 읽는 중 오류가 발생했습니다."));
    };

    reader.readAsArrayBuffer(file);
  });
}

async function handleFileChange(event) {
  const file = event.target.files[0];
  resetState();
  logContainer.innerHTML = "";

  if (!file) {
    appendLog("파일이 선택되지 않았습니다.", "error");
    sendButton.disabled = true;
    return;
  }

  try {
    const rows = await parseExcelFile(file);
    parsedRows = rows;
    totalCount = rows.length;
    appendLog(`${totalCount} emails detected`, "info");
    updateStatus(0);
    sendButton.disabled = totalCount === 0;
  } catch (error) {
    appendLog(error.message || "엑셀 파일을 처리하는 중 오류가 발생했습니다.", "error");
    sendButton.disabled = true;
  }
}

async function sendEmails() {
  if (isSending) return;

  if (!parsedRows || parsedRows.length === 0) {
    appendLog("먼저 올바른 엑셀 파일을 업로드해 주세요.", "error");
    alert("엑셀 파일을 먼저 업로드해 주세요.");
    return;
  }

  if (!SERVICE_ID || !TEMPLATE_ID || !PUBLIC_KEY || SERVICE_ID === "YOUR_SERVICE_ID") {
    appendLog("EmailJS 설정이 완료되지 않았습니다. script.js의 CONFIGURATION 섹션을 확인하세요.", "error");
    alert("EmailJS 설정을 먼저 완료해주세요. (SERVICE_ID, TEMPLATE_ID, PUBLIC_KEY)");
    return;
  }

  isSending = true;
  sendButton.disabled = true;

  appendLog("이메일 발송을 시작합니다...", "info");

  for (let index = 0; index < parsedRows.length; index++) {
    const row = parsedRows[index];
    const email = String(row.email || "").trim();
    const name = String(row.name || "").trim();
    const message = String(row.message || "").trim();

    const currentNumber = index + 1;
    updateStatus(currentNumber);

    if (!email) {
      appendLog(`행 ${currentNumber}: 이메일 주소가 없습니다. 건너뜁니다.`, "error");
      failureCount++;
      continue;
    }

    appendLog(`Sending email to ${email}`, "info");

    const templateParams = {
      to_email: email,
      name: name,
      message: message,
    };

    try {
      // EmailJS: emailjs.send(serviceID, templateID, templateParams)
      // eslint-disable-next-line no-await-in-loop
      await emailjs.send(SERVICE_ID, TEMPLATE_ID, templateParams);
      successCount++;
      appendLog(`${email} → 발송되었습니다`, "success");
    } catch (error) {
      failureCount++;
      appendLog(
        `${email} → 발송 실패 (${error && (error.text || error.message) ? error.text || error.message : "알 수 없는 오류"})`,
        "error"
      );
    }
  }

  updateStatus(totalCount);
  isSending = false;
  sendButton.disabled = false;

  appendLog(
    `완료: 총 ${totalCount}건 중 성공 ${successCount}건, 실패 ${failureCount}건`,
    failureCount > 0 ? "error" : "success"
  );
}

// 이벤트 바인딩
if (fileInput) {
  fileInput.addEventListener("change", handleFileChange);
}

if (sendButton) {
  sendButton.addEventListener("click", () => {
    sendEmails();
  });
}

