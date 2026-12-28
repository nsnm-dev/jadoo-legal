/**
 * 아이자두 (i-JaDo) Public Legal Portal — Live Supabase Version History Loader
 * Automatically fetches all published versions (`announced`, `active`, `archived`)
 * from `public.legal_documents` so the public web page and in-app modal share one SSOT.
 */
(function () {
  const SUPABASE_URL = "https://hcfsofzdldifycmcspnp.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_MRJYRaPzq1BQcuxNR8aItA_ISAfW3_t";

  const STATUS_KO = {
    announced: "시행 예정",
    active: "현행",
    archived: "이전 버전",
  };

  function formatKoDate(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso).slice(0, 10);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}년 ${m}월 ${day}일`;
  }

  function renderDoc(doc, announce) {
    const titleEl = document.getElementById("doc-title");
    const metaEl = document.getElementById("doc-meta");
    const summaryWrap = document.getElementById("doc-summary-wrap");
    const summaryTitle = document.getElementById("doc-summary-title");
    const summaryBody = document.getElementById("doc-summary-body");
    const bodyEl = document.getElementById("doc-body");
    const statusEl = document.getElementById("version-status");

    const statusLabel = STATUS_KO[doc.status] || doc.status;

    if (titleEl) titleEl.textContent = doc.title_ko;
    if (metaEl) {
      metaEl.textContent = `버전 v${doc.version} (${statusLabel}) · 공고일 ${formatKoDate(doc.announced_at)} · 시행일 ${formatKoDate(doc.effective_at)}`;
    }
    if (summaryWrap && summaryTitle && summaryBody) {
      if (doc.summary_of_changes_ko && doc.summary_of_changes_ko.trim()) {
        summaryWrap.hidden = false;
        summaryTitle.textContent = `v${doc.version} 주요 개정 안내`;
        summaryBody.textContent = doc.summary_of_changes_ko;
      } else {
        summaryWrap.hidden = true;
      }
    }
    if (bodyEl) {
      bodyEl.textContent = doc.body_md;
    }
    if (announce && statusEl) {
      statusEl.textContent = `${doc.title_ko} v${doc.version} (${statusLabel}) 내용으로 바꿨어요.`;
    }
  }

  function applyOfflineFallback(selectEl, offlineNoteEl, syncNoteEl) {
    const msg =
      "네트워크 연결이 불안정하거나 이력을 불러오지 못해 현재 시행 중인 버전만 볼 수 있어요.";
    if (selectEl) {
      const selectedOpt =
        selectEl.options[selectEl.selectedIndex] || selectEl.options[0];
      Array.from(selectEl.options).forEach((opt) => {
        if (opt !== selectedOpt) opt.disabled = true;
      });
      selectEl.disabled = true;
    }
    if (offlineNoteEl) {
      offlineNoteEl.textContent = msg;
      offlineNoteEl.hidden = false;
    }
    if (syncNoteEl) {
      syncNoteEl.textContent = "현재 시행 중인 버전만 표시 중이에요";
    }
  }

  async function initLegalPage() {
    const docType = document.body.getAttribute("data-legal-doc-type");
    if (!docType) return;

    const selectEl = document.getElementById("version-select");
    const offlineNoteEl = document.getElementById("version-offline-note");
    const syncNoteEl = document.getElementById("sync-note");

    try {
      const url = `${SUPABASE_URL}/rest/v1/legal_documents?doc_type=eq.${encodeURIComponent(docType)}&status=in.(announced,active,archived)&order=effective_at.desc,created_at.desc`;
      const res = await fetch(url, {
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const docs = await res.json();
      if (!Array.isArray(docs) || docs.length === 0) {
        applyOfflineFallback(selectEl, offlineNoteEl, syncNoteEl);
        return;
      }

      const params = new URLSearchParams(window.location.search);
      const requestedVer = params.get("v");
      const defaultDoc =
        (requestedVer && docs.find((d) => d.version === requestedVer)) ||
        docs.find((d) => d.status === "active") ||
        docs[0];

      if (selectEl) {
        selectEl.disabled = false;
        selectEl.innerHTML = "";
        docs.forEach((d) => {
          const opt = document.createElement("option");
          opt.value = d.version;
          opt.textContent = `v${d.version} (${STATUS_KO[d.status] || d.status}) · ${formatKoDate(d.effective_at)}`;
          if (d.version === defaultDoc.version) opt.selected = true;
          selectEl.appendChild(opt);
        });
        selectEl.addEventListener("change", (ev) => {
          const chosen = docs.find((d) => d.version === ev.target.value);
          if (chosen) {
            renderDoc(chosen, true);
            const nextUrl = new URL(window.location.href);
            nextUrl.searchParams.set("v", chosen.version);
            window.history.replaceState({}, "", nextUrl.toString());
          }
        });
      }

      if (offlineNoteEl) {
        offlineNoteEl.textContent = "";
        offlineNoteEl.hidden = true;
      }

      renderDoc(defaultDoc, false);
      if (syncNoteEl) {
        syncNoteEl.textContent = "최신 버전을 보고 있어요";
      }
    } catch {
      applyOfflineFallback(selectEl, offlineNoteEl, syncNoteEl);
    }
  }

  document.addEventListener("DOMContentLoaded", initLegalPage);
})();
