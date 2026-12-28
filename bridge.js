/**
 * 아이자두 (i-JaDo) Shared Bridge Script (go.html · gift.html · invite.html)
 * Handles share/referral/family-invite parameters, truthful iOS fallback,
 * missing-code recovery, and accessible clipboard feedback.
 */
(function () {
  var REFERRAL_PLUM_REWARD = 15;
  var PLAY_BASE_URL = "https://play.google.com/store/apps/details?id=com.jadoo.app";

  var COPY_BY_SRC = {
    poster: {
      pill: "붙여두는 4컷 벽그림을 보고 오셨네요",
      title: "우리 집 욕실·현관에도\n4컷 벽그림을 붙여 보세요",
      desc: "아이자두에서 우리 아이 이름과 좋아하는 캐릭터로 4컷 벽그림을 만들고, 그림책으로도 함께 따라 할 수 있어요.",
    },
    grad: {
      pill: "스스로 졸업장을 보고 오셨네요, 반가워요",
      title: "우리 아이도 잔소리 없이\n혼자 척척 해내는 하루를 시작해요",
      desc: "같이 연습하다가 어느 날 혼자 척척 해내는 순간! 4컷 그림책 아이자두와 지금 무료로 시작해 보세요.",
    },
    first: {
      pill: "처음 혼자 해낸 기록을 보고 오셨네요, 반가워요",
      title: "오늘 처음 혼자 해낸 감동,\n우리 아이에게도 선물해 주세요",
      desc: "하루·보리·몽이·콩이와 4컷 그림책을 따라 하다 보면, 양치·옷 입기·정리정돈을 어느새 혼자 해내요.",
    },
    dna: {
      pill: "우리 아이 이번 주 기록을 보고 오셨네요",
      title: "우리 아이는 어떤 모습일까요?\n무료로 알아보세요",
      desc: "매일의 '같이 했어요'와 '혼자 해냈어요!' 기록으로 우리 아이만의 이번 주 습관 기록을 만들어 드려요.",
    },
    routine: {
      pill: "다른 집은 어떻게 할까요?",
      title: "또래 부모가 나눠준 루틴을\n우리 집에 담아요",
      desc: "양치하기부터 아침 등원 준비까지! 또래 부모가 나눠준 루틴을 우리 집에 담아 4컷 그림책으로 시작할 수 있어요.",
    },
    handoff: {
      pill: "오늘은 누가 도와줄까요?",
      title: "오늘 할 일을\n가족과 나눠요",
      desc: "오늘 아이와 해야 할 루틴과 한마디 메모를 받아 4컷 그림책을 켜주기만 하면 아이가 즐겁게 따라 해요.",
    },
    ref: {
      pill: "육아 친구의 자두 선물이 도착했어요",
      title: "친구 선물로 시작하고\n" + REFERRAL_PLUM_REWARD + "자두를 받아 가세요",
      desc: "자두로 새 습관 그림책과 캐릭터를 열 수 있어요. 아래 버튼으로 앱을 설치하고 시작하면 두 가족 모두 " + REFERRAL_PLUM_REWARD + "자두를 자동으로 받아요.",
    },
  };

  function setMultilineText(el, text) {
    if (!el) return;
    el.textContent = "";
    var lines = String(text).split("\n");
    lines.forEach(function (line, index) {
      if (index > 0) el.appendChild(document.createElement("br"));
      el.appendChild(document.createTextNode(line));
    });
  }

  function detectPlatform() {
    var ua = navigator.userAgent || "";
    var isIOS =
      /iPad|iPhone|iPod/i.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    var isAndroid = /Android/i.test(ua);
    return { isIOS: isIOS, isAndroid: isAndroid };
  }

  function bindCopyButton(btn, feedbackEl, code, options) {
    if (!btn || !code) return;
    var defaultLabel = (options && options.defaultLabel) || btn.textContent;
    var copiedBtnLabel = (options && options.copiedBtnLabel) || "복사했어요";
    var copiedStatus =
      (options && options.copiedStatus) || "코드 '" + code + "'를 복사했어요.";
    var fallbackStatus =
      (options && options.fallbackStatus) ||
      "복사하지 못했어요. 코드 '" + code + "'를 직접 입력해 주세요.";
    var resetTimer = null;

    btn.addEventListener("click", function () {
      if (resetTimer) {
        clearTimeout(resetTimer);
        resetTimer = null;
      }

      function onSuccess() {
        btn.textContent = copiedBtnLabel;
        if (feedbackEl) feedbackEl.textContent = copiedStatus;
        resetTimer = setTimeout(function () {
          btn.textContent = defaultLabel;
          resetTimer = null;
        }, 3000);
      }

      function onFailure() {
        if (feedbackEl) feedbackEl.textContent = fallbackStatus;
      }

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(onSuccess).catch(onFailure);
      } else {
        onFailure();
      }
    });
  }

  function initReferralBridge(mode) {
    var params = new URLSearchParams(window.location.search);
    var hasExplicitSrc = params.has("src") && Boolean((params.get("src") || "").trim());
    var rawSrc = (params.get("src") || "").trim().toLowerCase();
    var ref = (params.get("ref") || "")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 10);

    var srcPillEl = document.getElementById("srcPill");
    var headlineEl = document.getElementById("headline");
    var subcopyEl = document.getElementById("subcopy");
    var refBoxEl = document.getElementById("refBox");
    var refLabelTextEl = document.getElementById("refLabelText");
    var refCodeValueEl = document.getElementById("refCodeValue");
    var refHintEl = document.getElementById("refHint");
    var copyRefBtn = document.getElementById("copyRefBtn");
    var copyFeedbackEl = document.getElementById("copyFeedback");
    var iosNoteEl = document.getElementById("iosNote");
    var playBtnWrapEl = document.getElementById("playBtnWrap");
    var playBtnEl = document.getElementById("playBtn");
    var openAppBtnEl = document.getElementById("openAppBtn");
    var recoveryLinkEl = document.getElementById("recoveryLink");

    var src = "direct";
    if (mode === "gift") {
      if (ref) {
        src = rawSrc && COPY_BY_SRC[rawSrc] ? rawSrc : "ref";
      } else {
        src = rawSrc && COPY_BY_SRC[rawSrc] ? rawSrc : "gift_missing";
      }
    } else {
      src = rawSrc || (ref ? "ref" : "direct");
    }

    if (mode === "gift" && !ref) {
      if (srcPillEl) srcPillEl.hidden = true;
      setMultilineText(headlineEl, "초대 코드가 빠진 링크예요");
      if (subcopyEl) {
        subcopyEl.textContent =
          "선물을 보내준 친구에게 초대 링크를 다시 받거나, 아래에서 아이자두를 먼저 살펴볼 수 있어요.";
      }
      if (refBoxEl) refBoxEl.hidden = true;
      if (openAppBtnEl) openAppBtnEl.hidden = true;
      if (recoveryLinkEl) recoveryLinkEl.hidden = false;
    } else {
      var picked = COPY_BY_SRC[src];
      if (picked) {
        if (srcPillEl) {
          var showPill = mode === "gift" ? true : hasExplicitSrc;
          srcPillEl.textContent = picked.pill;
          srcPillEl.hidden = !showPill;
        }
        setMultilineText(headlineEl, picked.title);
        if (subcopyEl) subcopyEl.textContent = picked.desc;
      } else if (srcPillEl) {
        srcPillEl.hidden = true;
      }
    }

    if (refLabelTextEl) {
      refLabelTextEl.textContent =
        "육아 친구 선물 · 두 가족 모두 " + REFERRAL_PLUM_REWARD + "자두";
    }
    if (refHintEl) {
      refHintEl.textContent = "";
      refHintEl.appendChild(
        document.createTextNode(
          "자두로 새 습관 그림책과 캐릭터를 열 수 있어요. 아래 버튼으로 앱을 설치하고 시작하면 "
        )
      );
      var strongReward = document.createElement("strong");
      strongReward.textContent =
        "두 가족 모두 " + REFERRAL_PLUM_REWARD + "자두가 자동으로 들어가요.";
      refHintEl.appendChild(strongReward);
      refHintEl.appendChild(document.createElement("br"));
      refHintEl.appendChild(
        document.createTextNode("(자동 적용되지 않으면 앱의 ")
      );
      var strongMenu = document.createElement("strong");
      strongMenu.textContent = "친구 선물";
      refHintEl.appendChild(strongMenu);
      refHintEl.appendChild(document.createTextNode(" 메뉴에 위 코드를 입력해 주세요)"));
    }

    function tryCopyRefSilent() {
      if (!ref) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(ref).catch(function () {});
      }
    }

    if (ref) {
      if (refBoxEl) refBoxEl.hidden = false;
      if (refCodeValueEl) refCodeValueEl.textContent = ref;
      if (openAppBtnEl) {
        openAppBtnEl.href = "jadoo://?ref=" + encodeURIComponent(ref);
      }
      bindCopyButton(copyRefBtn, copyFeedbackEl, ref, {
        defaultLabel: "친구 선물 코드 복사하기",
        copiedBtnLabel: "코드 복사 완료",
        copiedStatus: "친구 선물 코드 '" + ref + "'를 복사했어요.",
        fallbackStatus:
          "복사하지 못했어요. 코드 '" + ref + "'를 앱의 친구 선물 메뉴에 직접 입력해 주세요.",
      });
      if (playBtnEl) playBtnEl.addEventListener("click", tryCopyRefSilent);
      if (openAppBtnEl) openAppBtnEl.addEventListener("click", tryCopyRefSilent);
    }

    if (playBtnEl) {
      var referrer =
        "utm_source=" +
        encodeURIComponent(src) +
        "&utm_medium=share" +
        (ref
          ? "&utm_content=" + encodeURIComponent(ref) + "&ref=" + encodeURIComponent(ref)
          : "");
      playBtnEl.href = PLAY_BASE_URL + "&referrer=" + encodeURIComponent(referrer);
    }

    var platform = detectPlatform();
    if (platform.isIOS) {
      if (iosNoteEl) iosNoteEl.hidden = false;
      if (playBtnWrapEl) playBtnWrapEl.hidden = true;
      if (openAppBtnEl) openAppBtnEl.hidden = true;
      if (src === "ref" && subcopyEl) {
        subcopyEl.textContent = ref
          ? "자두로 새 습관 그림책과 캐릭터를 열 수 있어요. 아래 선물 코드를 복사해 두거나 안드로이드 기기에서 링크를 열면 두 가족 모두 " +
            REFERRAL_PLUM_REWARD +
            "자두를 받을 수 있어요."
          : "자두로 새 습관 그림책과 캐릭터를 열 수 있어요. 안드로이드 기기에서 시작하면 두 가족 모두 " +
            REFERRAL_PLUM_REWARD +
            "자두를 받을 수 있어요.";
      }
      if (refHintEl) {
        refHintEl.textContent = "";
        refHintEl.appendChild(
          document.createTextNode(
            "자두로 새 습관 그림책과 캐릭터를 열 수 있어요. 안드로이드 기기에서 앱을 설치해 시작하면 "
          )
        );
        var strongIosReward = document.createElement("strong");
        strongIosReward.textContent =
          "두 가족 모두 " + REFERRAL_PLUM_REWARD + "자두가 자동으로 들어가요.";
        refHintEl.appendChild(strongIosReward);
        refHintEl.appendChild(document.createElement("br"));
        refHintEl.appendChild(
          document.createTextNode("(자동 적용되지 않으면 앱의 ")
        );
        var strongIosMenu = document.createElement("strong");
        strongIosMenu.textContent = "친구 선물";
        refHintEl.appendChild(strongIosMenu);
        refHintEl.appendChild(
          document.createTextNode(" 메뉴에 위 코드를 입력해 주세요)")
        );
      }
    }
  }

  function initInviteBridge() {
    var params = new URLSearchParams(window.location.search);
    var raw = (params.get("code") || "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 8);

    var titleEl = document.getElementById("invite-title");
    var descEl = document.getElementById("invite-desc");
    var codeLabelEl = document.getElementById("code-label");
    var codeEl = document.getElementById("invite-code");
    var openBtn = document.getElementById("open-app-btn");
    var copyBtn = document.getElementById("copy-code-btn");
    var storeWrap = document.getElementById("store-install-wrap");
    var storeBtn = document.getElementById("store-btn");
    var feedbackEl = document.getElementById("copy-feedback");
    var iosNoteEl = document.getElementById("ios-note");
    var iosNoteBodyEl = document.getElementById("ios-note-body");
    var recoveryLink = document.getElementById("invite-recovery-link");

    var deepLink = raw ? "jadoo://invite?code=" + encodeURIComponent(raw) : "";

    if (raw) {
      if (codeEl) codeEl.textContent = raw;
      if (openBtn) openBtn.setAttribute("href", deepLink);
      if (storeBtn) {
        var invRef =
          "utm_source=family_invite&utm_medium=invite&invite=" +
          encodeURIComponent(raw);
        storeBtn.setAttribute(
          "href",
          PLAY_BASE_URL + "&referrer=" + encodeURIComponent(invRef)
        );
      }
      bindCopyButton(copyBtn, feedbackEl, raw, {
        defaultLabel: "초대 코드 복사하기",
        copiedBtnLabel: "코드 복사 완료",
        copiedStatus: "초대 코드 '" + raw + "'를 복사했어요.",
        fallbackStatus:
          "복사하지 못했어요. 초대 코드 '" + raw + "'를 앱에 직접 입력해 주세요.",
      });
    } else {
      setMultilineText(titleEl, "초대 코드가 빠진 링크예요");
      if (descEl) {
        descEl.textContent =
          "초대해 준 가족에게 초대 링크를 다시 받거나, 아래에서 아이자두를 먼저 살펴볼 수 있어요.";
      }
      if (codeLabelEl) {
        codeLabelEl.textContent = "초대 코드를 확인할 수 없어요";
      }
      if (codeEl) {
        codeEl.textContent =
          "초대 코드를 찾지 못했어요. 보내준 분께 링크를 다시 받아 주세요.";
        codeEl.className = "code-missing";
      }
      if (openBtn) openBtn.hidden = true;
      if (copyBtn) copyBtn.hidden = true;
      if (recoveryLink) recoveryLink.hidden = false;
    }

    var platform = detectPlatform();
    if (platform.isIOS) {
      if (raw && descEl) {
        descEl.textContent =
          "아래에서 초대 코드를 복사해 두거나, 안드로이드 기기에서 링크를 열어 바로 시작해 주세요.";
      }
      if (iosNoteEl) {
        if (!raw && iosNoteBodyEl) {
          iosNoteBodyEl.textContent =
            "아이폰 버전은 준비 중이에요. 안드로이드 기기에서 가족이 보낸 초대 링크를 다시 열어 주세요.";
        }
        iosNoteEl.hidden = false;
      }
      if (openBtn) openBtn.hidden = true;
      if (storeWrap) storeWrap.hidden = true;
    } else if (raw && platform.isAndroid) {
      setTimeout(function () {
        window.location.href = deepLink;
      }, 350);
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    var mode = document.body.getAttribute("data-bridge-mode");
    if (mode === "go" || mode === "gift") {
      initReferralBridge(mode);
    } else if (mode === "invite") {
      initInviteBridge();
    }
  });
})();
