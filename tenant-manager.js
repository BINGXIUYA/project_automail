// 임차인 관리 모듈 (localStorage 기반 CRUD)
// storage key
const TENANT_STORAGE_KEY = "tenant_list";

function loadTenantsFromStorage() {
  try {
    const raw = localStorage.getItem(TENANT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

function saveTenantsToStorage(list) {
  localStorage.setItem(TENANT_STORAGE_KEY, JSON.stringify(list));
}

window.TenantManager = (function () {
  let tenants = loadTenantsFromStorage();
  let editingId = null;
  let pendingDeleteId = null;

  // DOM
  const tenantModalOverlay = document.getElementById("tenantModalOverlay");
  const closeTenantModalButton = document.getElementById("closeTenantModalButton");
  const tenantForm = document.getElementById("tenantForm");
  const tenantTableBody = document.getElementById("tenantTableBody");
  const tenantSearchInput = document.getElementById("tenantSearchInput");
  const tenantFormResetButton = document.getElementById("tenantFormResetButton");
  const confirmModalOverlay = document.getElementById("confirmModalOverlay");
  const confirmCancelButton = document.getElementById("confirmCancelButton");
  const confirmDeleteButton = document.getElementById("confirmDeleteButton");

  const f = {
    tenant_name: document.getElementById("tm_tenant_name"),
    tenant_email: document.getElementById("tm_tenant_email"),
    tenant_phone: document.getElementById("tm_tenant_phone"),
    building_name: document.getElementById("tm_building_name"),
    unit_number: document.getElementById("tm_unit_number"),
    monthly_rent: document.getElementById("tm_monthly_rent"),
    deposit: document.getElementById("tm_deposit"),
    contract_start: document.getElementById("tm_contract_start"),
    contract_end: document.getElementById("tm_contract_end"),
    note: document.getElementById("tm_note"),
  };

  function dispatchListUpdated() {
    document.dispatchEvent(new CustomEvent("tenantListUpdated"));
  }

  function formatNumber(value) {
    const num = String(value || "").replace(/,/g, "");
    if (!num || Number.isNaN(Number(num))) return "";
    return Number(num).toLocaleString("ko-KR");
  }

  function normalizeNumber(value) {
    if (!value) return "";
    return String(value).replace(/,/g, "");
  }

  function validateTenantForm() {
    const name = f.tenant_name.value.trim();
    const email = f.tenant_email.value.trim();
    if (!name) {
      window.AppUI?.showToast("임차인 이름을 입력해 주세요.", "warning");
      return false;
    }
    if (!email) {
      window.AppUI?.showToast("임차인 이메일을 입력해 주세요.", "warning");
      return false;
    }
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email)) {
      window.AppUI?.showToast("임차인 이메일 형식이 올바르지 않습니다.", "warning");
      return false;
    }
    return true;
  }

  function getFormData() {
    return {
      id: editingId || `tenant_${Date.now()}`,
      tenant_name: f.tenant_name.value.trim(),
      tenant_email: f.tenant_email.value.trim(),
      tenant_phone: f.tenant_phone.value.trim(),
      building_name: f.building_name.value.trim(),
      unit_number: f.unit_number.value.trim(),
      contract_start: f.contract_start.value,
      contract_end: f.contract_end.value,
      deposit: normalizeNumber(f.deposit.value),
      monthly_rent: normalizeNumber(f.monthly_rent.value),
      note: f.note.value.trim(),
    };
  }

  function setFormData(tenant) {
    if (!tenant) return;
    f.tenant_name.value = tenant.tenant_name || "";
    f.tenant_email.value = tenant.tenant_email || "";
    f.tenant_phone.value = tenant.tenant_phone || "";
    f.building_name.value = tenant.building_name || "";
    f.unit_number.value = tenant.unit_number || "";
    f.contract_start.value = tenant.contract_start || "";
    f.contract_end.value = tenant.contract_end || "";
    f.deposit.value = tenant.deposit ? formatNumber(tenant.deposit) : "";
    f.monthly_rent.value = tenant.monthly_rent ? formatNumber(tenant.monthly_rent) : "";
    f.note.value = tenant.note || "";
  }

  function resetForm() {
    editingId = null;
    if (tenantForm) tenantForm.reset();
  }

  function renderTenantTable(filter = "") {
    if (!tenantTableBody) return;
    tenantTableBody.innerHTML = "";

    const q = filter.trim().toLowerCase();
    const filtered = tenants.filter((t) => {
      if (!q) return true;
      return (
        (t.tenant_name || "").toLowerCase().includes(q) ||
        (t.building_name || "").toLowerCase().includes(q) ||
        (t.unit_number || "").toLowerCase().includes(q)
      );
    });

    filtered.forEach((t) => {
      const tr = document.createElement("tr");

      const tdName = document.createElement("td");
      tdName.textContent = t.tenant_name || "";
      const tdEmail = document.createElement("td");
      tdEmail.textContent = t.tenant_email || "";
      const tdBuilding = document.createElement("td");
      tdBuilding.textContent = t.building_name || "";
      const tdUnit = document.createElement("td");
      tdUnit.textContent = t.unit_number || "";
      const tdRent = document.createElement("td");
      tdRent.textContent = t.monthly_rent ? formatNumber(t.monthly_rent) : "";

      const tdEdit = document.createElement("td");
      const editBtn = document.createElement("button");
      editBtn.className = "btn-secondary";
      editBtn.textContent = "수정";
      editBtn.addEventListener("click", () => {
        editingId = t.id;
        setFormData(t);
      });
      tdEdit.appendChild(editBtn);

      const tdDelete = document.createElement("td");
      const delBtn = document.createElement("button");
      delBtn.className = "btn-secondary";
      delBtn.textContent = "삭제";
      delBtn.addEventListener("click", () => {
        pendingDeleteId = t.id;
        if (confirmModalOverlay) confirmModalOverlay.style.display = "flex";
      });
      tdDelete.appendChild(delBtn);

      tr.appendChild(tdName);
      tr.appendChild(tdEmail);
      tr.appendChild(tdBuilding);
      tr.appendChild(tdUnit);
      tr.appendChild(tdRent);
      tr.appendChild(tdEdit);
      tr.appendChild(tdDelete);

      tenantTableBody.appendChild(tr);
    });
  }

  function openModal() {
    if (tenantModalOverlay) {
      tenantModalOverlay.style.display = "flex";
    }
    renderTenantTable(tenantSearchInput?.value || "");
  }

  function closeModal() {
    if (tenantModalOverlay) {
      tenantModalOverlay.style.display = "none";
    }
    resetForm();
  }

  function initEvents() {
    if (tenantForm) {
      tenantForm.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!validateTenantForm()) return;
        const data = getFormData();
        const existsIndex = tenants.findIndex((t) => t.id === data.id);
        if (existsIndex >= 0) {
          tenants[existsIndex] = data;
          window.AppUI?.showToast("임차인 정보가 수정되었습니다.", "success");
        } else {
          tenants.push(data);
          window.AppUI?.showToast("임차인이 저장되었습니다.", "success");
        }
        saveTenantsToStorage(tenants);
        renderTenantTable(tenantSearchInput?.value || "");
        dispatchListUpdated();
        editingId = data.id;
      });
    }

    if (tenantFormResetButton) {
      tenantFormResetButton.addEventListener("click", () => {
        resetForm();
      });
    }

    if (tenantSearchInput) {
      tenantSearchInput.addEventListener("input", () => {
        renderTenantTable(tenantSearchInput.value);
      });
    }

    if (closeTenantModalButton) {
      closeTenantModalButton.addEventListener("click", () => {
        closeModal();
      });
    }

    if (tenantModalOverlay) {
      tenantModalOverlay.addEventListener("click", (event) => {
        if (event.target === tenantModalOverlay) {
          closeModal();
        }
      });
    }

    if (confirmCancelButton && confirmModalOverlay) {
      confirmCancelButton.addEventListener("click", () => {
        pendingDeleteId = null;
        confirmModalOverlay.style.display = "none";
      });
    }

    if (confirmDeleteButton && confirmModalOverlay) {
      confirmDeleteButton.addEventListener("click", () => {
        if (pendingDeleteId) {
          tenants = tenants.filter((t) => t.id !== pendingDeleteId);
          saveTenantsToStorage(tenants);
          renderTenantTable(tenantSearchInput?.value || "");
          dispatchListUpdated();
          window.AppUI?.showToast("임차인 정보가 삭제되었습니다.", "success");
        }
        pendingDeleteId = null;
        confirmModalOverlay.style.display = "none";
      });
    }

    // 숫자 필드는 입력 시 자동 콤마
    [f.monthly_rent, f.deposit].forEach((el) => {
      if (!el) return;
      el.addEventListener("input", (e) => {
        const value = e.target.value.replace(/[^\d]/g, "");
        e.target.value = formatNumber(value);
      });
    });
  }

  // 초기 렌더
  renderTenantTable("");
  initEvents();
  dispatchListUpdated();

  return {
    openModal,
    getTenants() {
      return tenants.slice();
    },
  };
})();

