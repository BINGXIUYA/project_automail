// CONFIGURATION
// EmailJS 대시보드에서 발급받은 값으로 교체하세요.
// EmailJS 템플릿은 다음 변수만 사용합니다:
// - to_email
// - subject
// - message_html
const SERVICE_ID = "service_rhup5ef";
const TEMPLATE_ID = "template_3kdicn4";
const PUBLIC_KEY = "4985bCoyLmHDjzRk4";

// EmailJS 초기화
if (typeof emailjs !== "undefined") {
  emailjs.init(PUBLIC_KEY);
}

// 상태 관리
let totalCount = 0;
let successCount = 0;
let failureCount = 0;
let isSending = false;
let lastFailedRecipients = [];

// 공용 UI 유틸 (tenant-manager.js에서도 사용)
window.AppUI = {
  showToast(message, type = "success") {
    const container = document.getElementById("toastContainer");
    if (!container) return;
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      setTimeout(() => {
        container.removeChild(toast);
      }, 200);
    }, 2500);
  },
};

// DOM 요소
const tenantSelect = document.getElementById("tenantSelect");
const tenantNameInput = document.getElementById("tenant_name");
const tenantEmailInput = document.getElementById("tenant_email");
const billingMonthInput = document.getElementById("billing_month");
const amountInput = document.getElementById("amount");
const taxInvoiceDateInput = document.getElementById("tax_invoice_date");
const paymentDueDateInput = document.getElementById("payment_due_date");
const invoiceDateInput = document.getElementById("invoice_date");
const bankNameInput = document.getElementById("bank_name");
const bankAccountInput = document.getElementById("bank_account");
const accountHolderInput = document.getElementById("account_holder");
const landlordNameInput = document.getElementById("landlord_name");
const landlordContactInput = document.getElementById("landlord_contact");
const buildingNameInput = document.getElementById("building_name");
const commonNoticeInput = document.getElementById("common_notice");

const sendButton = document.getElementById("sendButton");
const sendAllButton = document.getElementById("sendAllTenantsButton");
const retryFailedButton = document.getElementById("retryFailedButton");

const logContainer = document.getElementById("log");
const mailSummary = document.getElementById("mailSummary");
const mailFailures = document.getElementById("mailFailures");
const statusDetail = document.getElementById("statusDetail");
const progressBarFill = document.getElementById("progressBarFill");
const progressCount = document.getElementById("progressCount");
const emailPreview = document.getElementById("emailPreview");

const openTenantManagerButton = document.getElementById("openTenantManagerButton");
const sendAllConfirmOverlay = document.getElementById("sendAllConfirmOverlay");
const sendAllConfirmMessage = document.getElementById("sendAllConfirmMessage");
const sendAllConfirmButton = document.getElementById("sendAllConfirmButton");
const sendAllCancelButton = document.getElementById("sendAllCancelButton");

// 유틸 함수
function appendLog(message, type = "info") {
  if (!logContainer) return;
  const line = document.createElement("div");
  line.className = `log-line ${type}`;
  line.textContent = message;
  logContainer.appendChild(line);
  logContainer.scrollTop = logContainer.scrollHeight;
}

function updateStatus(processedCount = 0) {
  if (typeof totalCount !== "number" || totalCount < 0) totalCount = 0;
  const safeProcessed = Math.max(0, Math.min(processedCount, totalCount));

  if (progressCount) {
    progressCount.textContent = `${safeProcessed} / ${totalCount}`;
  }
  if (progressBarFill) {
    const percent = totalCount === 0 ? 0 : (safeProcessed / totalCount) * 100;
    progressBarFill.style.width = `${percent}%`;
  }
  if (statusDetail) {
    if (totalCount === 0) {
      statusDetail.textContent = "준비됨";
    } else {
      statusDetail.textContent = `성공: ${successCount} / 실패: ${failureCount}`;
    }
  }
}

function formatNumberWithCommas(value) {
  const num = String(value || "").replace(/,/g, "");
  if (!num || Number.isNaN(Number(num))) return "";
  return Number(num).toLocaleString("ko-KR");
}

function parseNumber(value) {
  if (!value) return "";
  const cleaned = String(value).replace(/,/g, "");
  return cleaned;
}

function isValidEmail(email) {
  const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return pattern.test(email);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// 이메일 템플릿 HTML 생성 (미리보기 + 실제 발송 공통)
function generateEmailHTML(values) {
  const {
    tenant_name,
    billing_month,
    amount,
    tax_invoice_date,
    payment_due_date,
    invoice_date,
    bank_name,
    bank_account,
    account_holder,
    landlord_name,
    landlord_contact,
    building_name,
    common_notice,
  } = values;

  const template = `
<div style="font-family: Arial, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif; background:#f5f7fa; padding:30px">

<div style="max-width:620px; margin:auto; background:white; border-radius:8px; padding:35px; box-shadow:0 2px 6px rgba(0,0,0,0.08)">

<div style="border-bottom:2px solid #2c3e50; padding-bottom:15px; margin-bottom:25px">
<h2 style="margin:0; color:#2c3e50">
임대료 납부 안내
</h2>

<div style="font-size:13px; color:#666; margin-top:5px">
${billing_month || "{{billing_month}}"} 임대료 청구 안내
</div>
</div>

<p style="font-size:15px; margin-bottom:20px">
안녕하세요 <strong>${tenant_name || "{{tenant_name}}"}</strong>님.
</p>

<p style="font-size:15px">
${landlord_name || "{{landlord_name}}"}입니다.<br>
${billing_month || "{{billing_month}}"} 임대료 납부 관련하여 아래와 같이 안내드립니다.
</p>

<table style="width:100%; border-collapse:collapse; margin-top:25px; font-size:14px">

<tr>
<td style="border:1px solid #e3e6ea; padding:10px; background:#f7f9fc; width:40%">
청구 월
</td>
<td style="border:1px solid #e3e6ea; padding:10px">
${billing_month || "{{billing_month}}"}
</td>
</tr>

<tr>
<td style="border:1px solid #e3e6ea; padding:10px; background:#f7f9fc">
청구 금액
</td>
<td style="border:1px solid #e3e6ea; padding:10px; font-weight:bold; color:#2c3e50">
${amount ? `${amount} 원` : "{{amount}} 원"}
</td>
</tr>

<tr>
<td style="border:1px solid #e3e6ea; padding:10px; background:#f7f9fc">
세금계산서 발행일
</td>
<td style="border:1px solid #e3e6ea; padding:10px">
${tax_invoice_date || "{{tax_invoice_date}}"}
</td>
</tr>

<tr>
<td style="border:1px solid #e3e6ea; padding:10px; background:#f7f9fc">
입금 기한
</td>
<td style="border:1px solid #e3e6ea; padding:10px">
${payment_due_date || "{{payment_due_date}}"}
</td>
</tr>

<tr>
<td style="border:1px solid #e3e6ea; padding:10px; background:#f7f9fc">
메일 발송일
</td>
<td style="border:1px solid #e3e6ea; padding:10px">
${invoice_date || "{{invoice_date}}"}
</td>
</tr>

</table>

<div style="margin-top:30px; padding:18px; background:#f7f9fc; border-radius:6px">

<div style="font-weight:bold; margin-bottom:10px; font-size:15px">
입금 계좌 안내
</div>

<div style="font-size:14px; line-height:1.8">

은행 : ${bank_name || "{{bank_name}}"} <br>
계좌번호 : ${bank_account || "{{bank_account}}"} <br>
예금주 : ${account_holder || "{{account_holder}}"}

</div>

</div>

<div style="margin-top:25px; font-size:14px; color:#444; line-height:1.7">

입금 기한 내 납부 부탁드립니다.<br>
세금계산서는 안내된 발행일 기준으로 발행될 예정입니다.

<br><br>

${common_notice || "{{common_notice}}"}

</div>

<div style="margin-top:35px; border-top:1px solid #eee; padding-top:20px">

<div style="font-size:14px; line-height:1.7">

감사합니다.<br><br>

<strong>${landlord_name || "{{landlord_name}}"}</strong><br>

${landlord_contact || "{{landlord_contact}}"}<br>

${building_name || "{{building_name}}"}

</div>

</div>

</div>

</div>
`;

  return template;
}

function getFormValuesForRecipient(overrides = {}) {
  const billing_month = billingMonthInput?.value || "";
  const rawAmount = overrides.amount ?? amountInput?.value ?? "";
  const formattedAmount = formatNumberWithCommas(rawAmount);

  return {
    tenant_name: overrides.tenant_name ?? (tenantNameInput?.value || ""),
    tenant_email: overrides.tenant_email ?? (tenantEmailInput?.value || ""),
    billing_month,
    amount: formattedAmount,
    tax_invoice_date: taxInvoiceDateInput?.value || "",
    payment_due_date: paymentDueDateInput?.value || "",
    invoice_date: invoiceDateInput?.value || "",
    bank_name: bankNameInput?.value || "",
    bank_account: bankAccountInput?.value || "",
    account_holder: accountHolderInput?.value || "",
    landlord_name: landlordNameInput?.value || "",
    landlord_contact: landlordContactInput?.value || "",
    building_name: overrides.building_name ?? (buildingNameInput?.value || ""),
    common_notice: commonNoticeInput?.value || "",
  };
}

function updatePreview() {
  if (!emailPreview) return;
  const values = getFormValuesForRecipient({});
  emailPreview.innerHTML = generateEmailHTML(values);
}

// 검증
function validateCommonFields() {
  const errors = [];
  if (!billingMonthInput?.value) errors.push("청구월");
  if (!bankNameInput?.value || !bankAccountInput?.value || !accountHolderInput?.value) {
    errors.push("계좌 정보");
  }
  if (!landlordNameInput?.value) errors.push("임대인 이름");

  if (errors.length > 0) {
    AppUI.showToast(`다음 정보를 먼저 입력해 주세요: ${errors.join(", ")}`, "warning");
    return false;
  }
  return true;
}

function validateSingleRecipient() {
  const email = tenantEmailInput?.value || "";
  if (!email || !isValidEmail(email)) {
    AppUI.showToast("유효한 수신자 이메일을 입력해 주세요.", "warning");
    return false;
  }
  if (!tenantNameInput?.value) {
    AppUI.showToast("임차인 이름을 입력해 주세요.", "warning");
    return false;
  }
  return true;
}

// 발송 공통 처리
async function processRecipients(recipients, { isRetry = false } = {}) {
  if (isSending) return;

  if (!SERVICE_ID || !TEMPLATE_ID || !PUBLIC_KEY || SERVICE_ID === "YOUR_SERVICE_ID") {
    appendLog("EmailJS 설정이 완료되지 않았습니다. script.js의 CONFIGURATION 섹션을 확인하세요.", "error");
    AppUI.showToast("EmailJS 설정을 먼저 완료해 주세요.", "error");
    return;
  }

  if (!Array.isArray(recipients) || recipients.length === 0) {
    appendLog("발송할 대상이 없습니다.", "error");
    AppUI.showToast("발송할 대상이 없습니다.", "warning");
    return;
  }

  if (mailSummary) mailSummary.textContent = "";
  if (mailFailures) mailFailures.textContent = "";
  lastFailedRecipients = [];
  totalCount = recipients.length;
  successCount = 0;
  failureCount = 0;
  updateStatus(0);

  isSending = true;
  if (sendButton) {
    sendButton.disabled = true;
    sendButton.textContent = isRetry ? "재발송 중..." : "발송 중...";
  }
  if (sendAllButton) sendAllButton.disabled = true;
  if (retryFailedButton) retryFailedButton.disabled = true;

  appendLog(isRetry ? "실패한 메일을 재발송합니다..." : "이메일 발송을 시작합니다...", "info");

  const failedEmails = [];

  for (let index = 0; index < recipients.length; index++) {
    const rec = recipients[index];
    const currentNumber = index + 1;
    updateStatus(currentNumber);

    const values = getFormValuesForRecipient({
      tenant_name: rec.tenant_name,
      tenant_email: rec.tenant_email,
      amount: rec.amount,
      building_name: rec.building_name,
    });

    const { tenant_name, tenant_email, billing_month, amount, building_name } = values;

    appendLog(`Sending email to ${tenant_email}`, "info");

    // 메일 제목 및 HTML 본문 생성
    const monthLabel = billing_month || "";
    const subject = `${monthLabel || "이번"} 월세 납부 요청`;
    const message_html = generateEmailHTML(values);

    const templateParams = {
      to_email: tenant_email,
      subject,
      message_html,
    };

    try {
      await emailjs.send(SERVICE_ID, TEMPLATE_ID, templateParams);
      successCount++;
      appendLog(`${tenant_email} → 발송되었습니다`, "success");
    } catch (error) {
      failureCount++;
      lastFailedRecipients.push(rec);
      failedEmails.push(tenant_email);
      appendLog(
        `${tenant_email} → 발송 실패 (${error && (error.text || error.message) ? error.text || error.message : "알 수 없는 오류"})`,
        "error"
      );
    }

    await sleep(500);
  }

  updateStatus(totalCount);
  isSending = false;

  if (sendButton) {
    sendButton.disabled = false;
    sendButton.textContent = "선택된 임차인에게 메일 발송";
  }
  if (sendAllButton) sendAllButton.disabled = false;

  const summaryText = `총 ${totalCount}개 중 ${successCount}개의 메일이 발송에 성공했습니다.`;
  appendLog(summaryText, failureCount > 0 ? "error" : "success");
  if (mailSummary) mailSummary.textContent = summaryText;

  if (failedEmails.length > 0) {
    const failureText = `${failedEmails.join(", ")} 에게 보낸 메일이 발송에 실패했습니다.`;
    appendLog(failureText, "error");
    if (mailFailures) mailFailures.textContent = failureText;
    if (retryFailedButton) {
      retryFailedButton.style.display = "inline-flex";
      retryFailedButton.disabled = false;
    }
    AppUI.showToast("일부 메일이 발송에 실패했습니다.", "warning");
  } else if (retryFailedButton) {
    retryFailedButton.style.display = "none";
    AppUI.showToast("모든 메일이 정상적으로 발송되었습니다.", "success");
  }
}

// 단일 임차인 발송
async function sendSingleEmail() {
  if (isSending) return;
  if (!validateCommonFields()) return;
  if (!validateSingleRecipient()) return;

  const tenant_email = tenantEmailInput?.value || "";
  const tenant_name = tenantNameInput?.value || "";
  const building_name = buildingNameInput?.value || "";
  const amount = parseNumber(amountInput?.value || "");

  if (!isValidEmail(tenant_email)) {
    AppUI.showToast("수신자 이메일 형식이 올바르지 않습니다.", "warning");
    return;
  }

  const recipients = [
    {
      tenant_email,
      tenant_name,
      amount,
      building_name,
    },
  ];

  await processRecipients(recipients, { isRetry: false });
}

// 전체 임차인 발송
async function confirmAndSendAllTenants() {
  if (isSending) return;
  if (!validateCommonFields()) return;

  const tenants = window.TenantManager ? window.TenantManager.getTenants() : [];
  if (!tenants || tenants.length === 0) {
    AppUI.showToast("저장된 임차인이 없습니다.", "warning");
    return;
  }

  const billing_month = billingMonthInput?.value || "";
  const monthLabel = billing_month || "해당";

  if (sendAllConfirmMessage) {
    sendAllConfirmMessage.textContent = `다음 임차인들에게 ${monthLabel} 월세 청구 메일을 발송하시겠습니까?\n총 ${tenants.length}명`;
  }
  if (sendAllConfirmOverlay) {
    sendAllConfirmOverlay.style.display = "flex";
  }
}

async function sendAllTenantsNow() {
  if (isSending) return;

  const tenants = window.TenantManager ? window.TenantManager.getTenants() : [];
  if (!tenants || tenants.length === 0) {
    AppUI.showToast("저장된 임차인이 없습니다.", "warning");
    return;
  }

  const recipients = tenants
    .filter((t) => t.tenant_email && isValidEmail(t.tenant_email))
    .map((t) => ({
      tenant_email: t.tenant_email,
      tenant_name: t.tenant_name,
      building_name: t.building_name || (buildingNameInput?.value || ""),
      amount: parseNumber(t.monthly_rent || ""),
    }));

  if (recipients.length === 0) {
    AppUI.showToast("유효한 이메일 주소를 가진 임차인이 없습니다.", "warning");
    return;
  }

  if (sendAllConfirmOverlay) {
    sendAllConfirmOverlay.style.display = "none";
  }

  await processRecipients(recipients, { isRetry: false });
}

// 실패 메일 재발송
async function resendFailedEmails() {
  if (isSending) return;
  if (!lastFailedRecipients || lastFailedRecipients.length === 0) {
    AppUI.showToast("재발송할 실패 메일이 없습니다.", "warning");
    return;
  }
  await processRecipients(lastFailedRecipients, { isRetry: true });
}

// 임차인 선택 → 자동 입력
function populateTenantSelect() {
  if (!tenantSelect || !window.TenantManager) return;
  const tenants = window.TenantManager.getTenants();
  tenantSelect.innerHTML = '<option value="">임차인을 선택하세요</option>';
  tenants.forEach((t, index) => {
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = `${t.tenant_name} (${t.building_name || ""} ${t.unit_number || ""})`;
    tenantSelect.appendChild(option);
  });
}

function handleTenantSelectChange() {
  if (!tenantSelect || !window.TenantManager) return;
  const idx = tenantSelect.value;
  const tenants = window.TenantManager.getTenants();
  const tenant = tenants[Number(idx)];
  if (!tenant) return;

  if (tenantNameInput) tenantNameInput.value = tenant.tenant_name || "";
  if (tenantEmailInput) tenantEmailInput.value = tenant.tenant_email || "";
  if (buildingNameInput && tenant.building_name) buildingNameInput.value = tenant.building_name;

  if (amountInput && tenant.monthly_rent) {
    amountInput.value = formatNumberWithCommas(tenant.monthly_rent);
  }

  updatePreview();
}

// 초기화
document.addEventListener("DOMContentLoaded", () => {
  // 오늘 날짜 기본값
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");
  if (invoiceDateInput) invoiceDateInput.value = `${yyyy}-${mm}-${dd}`;

  // 이벤트 바인딩
  if (amountInput) {
    amountInput.addEventListener("input", (e) => {
      const value = e.target.value.replace(/[^\d]/g, "");
      e.target.value = formatNumberWithCommas(value);
      updatePreview();
    });
  }

  const previewInputs = [
    tenantNameInput,
    billingMonthInput,
    taxInvoiceDateInput,
    paymentDueDateInput,
    invoiceDateInput,
    bankNameInput,
    bankAccountInput,
    accountHolderInput,
    landlordNameInput,
    landlordContactInput,
    buildingNameInput,
    commonNoticeInput,
  ];

  previewInputs.forEach((el) => {
    if (!el) return;
    el.addEventListener("input", updatePreview);
    el.addEventListener("change", updatePreview);
  });

  if (tenantSelect) {
    tenantSelect.addEventListener("change", handleTenantSelectChange);
  }

  if (sendButton) {
    sendButton.addEventListener("click", () => {
      sendSingleEmail();
    });
  }

  if (retryFailedButton) {
    retryFailedButton.addEventListener("click", () => {
      resendFailedEmails();
    });
  }

  if (sendAllButton) {
    sendAllButton.addEventListener("click", () => {
      confirmAndSendAllTenants();
    });
  }

  if (sendAllCancelButton && sendAllConfirmOverlay) {
    sendAllCancelButton.addEventListener("click", () => {
      sendAllConfirmOverlay.style.display = "none";
    });
  }

  if (sendAllConfirmButton) {
    sendAllConfirmButton.addEventListener("click", () => {
      sendAllTenantsNow();
    });
  }

  // 임차인 모달 열기
  if (openTenantManagerButton) {
    openTenantManagerButton.addEventListener("click", () => {
      if (window.TenantManager) {
        window.TenantManager.openModal();
      }
    });
  }

  // 초기에 임차인 셀렉트 채우기
  populateTenantSelect();
  updatePreview();
});

// 임차인 목록 변경 시 셀렉트 갱신
document.addEventListener("tenantListUpdated", () => {
  populateTenantSelect();
});

