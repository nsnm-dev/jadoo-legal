/**
 * 아이자두 (i-JaDo) Public Legal Portal — Live Supabase Version History Loader
 * Automatically fetches all published versions (`announced`, `active`, `archived`)
 * from `public.legal_documents` so the public web page and in-app modal share one SSOT.
 *
 * UI display follows Korean legal & major service conventions (시행일자 중심 표기)
 * while keeping internal `version` keys (`1.0.0`, `1.1.0`, ...) for DB/query compatibility.
 */
(function () {
  const SUPABASE_URL = "https://hcfsofzdldifycmcspnp.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_MRJYRaPzq1BQcuxNR8aItA_ISAfW3_t";

  const STATUS_KO = {
    announced: "시행 예정",
    active: "현행",
    archived: "이전",
  };

  function formatKoDate(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso).slice(0, 10);
    // Always format Korean legal effective/announcement dates in KST (UTC+9)
    const kst = new Date(d.getTime() + 9 * 60 * 60 * 1000);
    const y = kst.getUTCFullYear();
    const m = String(kst.getUTCMonth() + 1).padStart(2, "0");
    const day = String(kst.getUTCDate()).padStart(2, "0");
    return `${y}년 ${m}월 ${day}일`;
  }

  function buildRevisionLabel(doc, allDocs) {
    const dateKo = formatKoDate(doc.effective_at);
    const statusLabel = STATUS_KO[doc.status] || doc.status;
    const sameDateDocs = (allDocs || []).filter(
      (item) => formatKoDate(item.effective_at) === dateKo
    );
    if (sameDateDocs.length > 1) {
      const chronological = [...sameDateDocs].reverse();
      const idx = chronological.findIndex((item) => item.version === doc.version);
      const seq = idx >= 0 ? ` (${idx + 1}차)` : "";
      return `${dateKo} 시행${seq} · ${statusLabel}`;
    }
    return `${dateKo} 시행 (${statusLabel})`;
  }

  function buildSummaryHeading(doc, allDocs) {
    const dateKo = formatKoDate(doc.effective_at);
    const isInitial =
      doc.version === "1.0.0" &&
      (!allDocs || allDocs[allDocs.length - 1]?.version === doc.version);
    return isInitial ? `${dateKo} 제정 주요 안내` : `${dateKo} 주요 개정 안내`;
  }

  function renderDoc(doc, allDocs, announce) {
    const titleEl = document.getElementById("doc-title");
    const metaEl = document.getElementById("doc-meta");
    const summaryWrap = document.getElementById("doc-summary-wrap");
    const summaryTitle = document.getElementById("doc-summary-title");
    const summaryBody = document.getElementById("doc-summary-body");
    const bodyEl = document.getElementById("doc-body");
    const statusEl = document.getElementById("version-status");

    const statusLabel = STATUS_KO[doc.status] || doc.status;
    const effectiveKo = formatKoDate(doc.effective_at);
    const announcedKo = formatKoDate(doc.announced_at);

    if (titleEl) titleEl.textContent = doc.title_ko;
    if (metaEl) {
      metaEl.textContent = "";
      const effSpan = document.createElement("span");
      effSpan.className = "meta-chunk";
      effSpan.textContent = `시행일 ${effectiveKo} (${statusLabel})`;
      const sepSpan = document.createElement("span");
      sepSpan.setAttribute("aria-hidden", "true");
      sepSpan.textContent = "·";
      const annSpan = document.createElement("span");
      annSpan.className = "meta-chunk";
      annSpan.textContent = `공고일 ${announcedKo}`;
      metaEl.append(effSpan, sepSpan, annSpan);
    }
    if (summaryWrap && summaryTitle && summaryBody) {
      if (doc.summary_of_changes_ko && doc.summary_of_changes_ko.trim()) {
        summaryWrap.hidden = false;
        summaryTitle.textContent = buildSummaryHeading(doc, allDocs);
        summaryBody.textContent = doc.summary_of_changes_ko;
      } else {
        summaryWrap.hidden = true;
      }
    }
    if (bodyEl) {
      bodyEl.textContent = doc.body_md;
    }
    if (announce && statusEl) {
      statusEl.textContent = `${doc.title_ko} ${effectiveKo} 시행 (${statusLabel}) 내용으로 바꿨어요.`;
    }
  }

  function applyOfflineFallback(selectEl, offlineNoteEl, syncNoteEl) {
    const msg =
      "네트워크 연결이 불안정하거나 이력을 불러오지 못해 현재 시행 중인 내용만 볼 수 있어요.";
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
      syncNoteEl.textContent = "현재 시행 중인 내용만 표시 중이에요";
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
          opt.textContent = buildRevisionLabel(d, docs);
          if (d.version === defaultDoc.version) opt.selected = true;
          selectEl.appendChild(opt);
        });
        selectEl.addEventListener("change", (ev) => {
          const chosen = docs.find((d) => d.version === ev.target.value);
          if (chosen) {
            renderDoc(chosen, docs, true);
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

      renderDoc(defaultDoc, docs, false);
      if (syncNoteEl) {
        syncNoteEl.textContent = "최신 시행 내용을 보고 있어요";
      }
    } catch {
      applyOfflineFallback(selectEl, offlineNoteEl, syncNoteEl);
    }
  }

  document.addEventListener("DOMContentLoaded", initLegalPage);
})();
