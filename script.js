(() => {
  "use strict";

  document.documentElement.classList.add("js");

  const INVITE_TEXT = [
    "MARI, BERSUKACITALAH!",
    "Konser HUT ke-10 Mini World CREATA",
    "Indonesia — Malaysia",
    "",
    "Minggu, 20 Desember 2026",
    "Kumpul di map 18:30 WIB, konser mulai 19:00 WIB",
    "Request lagu 21:40 — 22:30 WIB",
    "Map: Graha Unesa, Surabaya",
    "Host: Xeonn",
    "UID host: 320454366",
    "",
    "Lineup:",
    "Ugast (Vocalist), Khairan (Lead Guitarist), Luki (Rhythm 1),",
    "Flaky (Rhythm 2), Dropxx (Bassist), Owens (Drummer), Onana (Keyboardist)",
    "",
    "Nanti kita nonton bareng, rayain 10 tahun Mini World CREATA,",
    "terus request lagu favorit kalian. Sampai ketemu di map!",
  ].join("\n");

  /* ---------- reveal on scroll ---------- */
  const revealEls = document.querySelectorAll(".reveal");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  if ("IntersectionObserver" in window && !reduceMotion.matches && revealEls.length) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" }
    );

    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-in"));
  }

  /* ---------- kilau kaca berlapis yang ngikutin kursor ---------- */
  const glassSelector = [
    ".topbar",
    ".eyebrow",
    ".hero__meta",
    ".scroll-cue",
    ".letter__card",
    ".detail-card",
    ".detail-card__icon",
    ".register__panel",
    ".register__form",
    ".register__count",
    ".register__field",
    ".register__result",
    ".timeline__item",
    ".badge",
    ".band__member",
    ".mapsteps",
    ".poster__frame",
    ".poster__hint",
    ".thanks__group",
    ".cta__inner",
    ".footer__inner",
    ".btn",
    ".profile",
    ".roster",
    ".roster__summary",
    ".roster__row",
    ".roster__refresh",
    ".lightbox",
    ".toast",
  ].join(", ");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

  if (finePointer.matches && !reduceMotion.matches) {
    const activeGlass = new Set();
    let glassFrame = 0;
    let pointerEvent = null;

    const paintGlass = () => {
      glassFrame = 0;
      if (!pointerEvent) return;

      const targets = [];
      let node =
        pointerEvent.target instanceof Element ? pointerEvent.target : null;

      while (node && node !== document.documentElement) {
        if (node.matches(glassSelector)) targets.push(node);
        node = node.parentElement;
      }

      activeGlass.forEach((el) => {
        if (!targets.includes(el)) {
          el.style.removeProperty("--mx");
          el.style.removeProperty("--my");
          activeGlass.delete(el);
        }
      });

      targets.forEach((el) => {
        activeGlass.add(el);
        const rect = el.getBoundingClientRect();
        if (!rect.width || !rect.height) return;

        const x = ((pointerEvent.clientX - rect.left) / rect.width) * 100;
        const y = ((pointerEvent.clientY - rect.top) / rect.height) * 100;
        el.style.setProperty("--mx", `${Math.min(100, Math.max(0, x)).toFixed(1)}%`);
        el.style.setProperty("--my", `${Math.min(100, Math.max(0, y)).toFixed(1)}%`);
      });
    };

    document.addEventListener(
      "pointermove",
      (event) => {
        pointerEvent = event;
        if (!glassFrame) glassFrame = window.requestAnimationFrame(paintGlass);
      },
      { passive: true }
    );

    const clearGlass = () => {
      activeGlass.forEach((el) => {
        el.style.removeProperty("--mx");
        el.style.removeProperty("--my");
      });
      activeGlass.clear();
    };

    document.documentElement.addEventListener("pointerleave", clearGlass);
    window.addEventListener("blur", clearGlass);
  }

  /* ---------- gelembung kaca dekoratif di tiap bagian ---------- */
  const liquidHosts = document.querySelectorAll(
    ".hero, .letter, .details, .register, .schedule, .band, .mapjournal, .posters, .cta, .thanks"
  );

  liquidHosts.forEach((host) => {
    if (host.querySelector(":scope > .liquid-field")) return;
    const field = document.createElement("div");
    field.className = "liquid-field";
    field.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 6; i += 1) {
      field.appendChild(document.createElement("span"));
    }
    host.prepend(field);
  });

  /* ---------- copy invitation ---------- */
  const toast = document.querySelector(".toast");
  let toastTimer;

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.classList.remove("is-visible");
    }, 2600);
  }

  function fallbackCopy(text) {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "0";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();

    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch {
      copied = false;
    }

    area.remove();
    return copied;
  }

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(INVITE_TEXT);
      showToast("Udah kesalin. Tinggal paste ke grup.");
    } catch {
      if (fallbackCopy(INVITE_TEXT)) {
        showToast("Udah kesalin. Tinggal paste ke grup.");
      } else {
        showToast("Gagal nyalin, coba lagi ya.");
      }
    }
  }

  document.querySelectorAll("[data-copy]").forEach((button) => {
    button.addEventListener("click", copyInvite);
  });

  /* ---------- lightbox ---------- */
  const lightbox = document.querySelector("#media-lightbox");
  const lightboxTriggers = document.querySelectorAll("[data-lightbox-open]");
  const lightboxClose = document.querySelector("[data-lightbox-close]");

  if (lightbox && lightboxTriggers.length) {
    const lightboxImage = lightbox.querySelector(".lightbox__img");
    const lightboxLabel = lightbox.querySelector(".lightbox__label");
    const lightboxCaption = lightbox.querySelector(".lightbox__caption");
    let lastTrigger = null;

    const fillLightbox = (trigger) => {
      const { src, alt, label, caption, w, h } = trigger.dataset;
      if (src) lightboxImage.src = src;
      if (alt) lightboxImage.alt = alt;
      if (label) lightboxLabel.textContent = label;
      if (caption) lightboxCaption.textContent = caption;
      lightbox.classList.toggle("is-wide", Number(w) > Number(h));
    };

    if (typeof lightbox.showModal === "function") {
      const unlock = () => document.body.classList.remove("is-locked");

      const openLightbox = (trigger) => {
        if (lightbox.open) return;
        lastTrigger = trigger;
        fillLightbox(trigger);
        lightbox.showModal();
        document.body.classList.add("is-locked");
      };

      const closeLightbox = () => {
        if (lightbox.open) lightbox.close();
        unlock();
        if (lastTrigger) lastTrigger.focus({ preventScroll: true });
      };

      lightboxTriggers.forEach((trigger) => {
        trigger.addEventListener("click", () => openLightbox(trigger));
      });

      lightboxClose?.addEventListener("click", closeLightbox);

      lightbox.addEventListener("click", (event) => {
        if (event.target === lightbox) closeLightbox();
      });

      lightbox.addEventListener("cancel", (event) => {
        event.preventDefault();
        closeLightbox();
      });

      lightbox.addEventListener("close", () => {
        unlock();
        if (lastTrigger) lastTrigger.focus({ preventScroll: true });
      });
    } else {
      lightboxTriggers.forEach((trigger) => {
        trigger.addEventListener("click", () => {
          const src = trigger.dataset.src || lightbox.querySelector("img")?.src;
          if (src) window.open(src, "_blank", "noopener");
        });
      });
    }
  }

  /* ---------- host profile ---------- */
  const profileModal = document.querySelector("#profile-modal");
  const profileTrigger = document.querySelector("[data-profile-open]");

  if (profileModal && profileTrigger && typeof profileModal.showModal === "function") {
    const UID = "320454366";
    const API_URL = `https://checkprofile.xeon-eb0.workers.dev/?uid=${UID}`;
    const PROXY_URL = `/api/profile?uid=${UID}`;
    const COUNTRIES = {
      ID: "Indonesia",
      MY: "Malaysia",
      SG: "Singapura",
      TH: "Thailand",
      PH: "Filipina",
      VN: "Vietnam",
    };
    const dateFormat = new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Asia/Jakarta",
    });

    const loadingState = profileModal.querySelector("[data-profile-loading]");
    const errorState = profileModal.querySelector("[data-profile-error]");
    const contentState = profileModal.querySelector("[data-profile-content]");
    const profileClose = profileModal.querySelector("[data-profile-close]");
    const profileRetry = profileModal.querySelector("[data-profile-retry]");
    const profileImage = profileModal.querySelector("[data-profile-image]");
    const profileInitial = profileModal.querySelector("[data-profile-initial]");
    const profileStatus = profileModal.querySelector("[data-profile-status]");
    const onlineText = profileModal.querySelector("[data-profile-online-text]");
    const nickText = profileModal.querySelector("[data-profile-nick]");
    const friendsText = profileModal.querySelector("[data-profile-friends]");
    const followersText = profileModal.querySelector("[data-profile-followers]");
    const followingText = profileModal.querySelector("[data-profile-following]");
    const countryText = profileModal.querySelector("[data-profile-country]");
    const activeText = profileModal.querySelector("[data-profile-active]");

    let profileCache = null;
    let activeRequest = 0;

    const setText = (node, value) => {
      if (node) node.textContent = value;
    };

    const setState = (state) => {
      if (loadingState) loadingState.hidden = state !== "loading";
      if (errorState) errorState.hidden = state !== "error";
      if (contentState) contentState.hidden = state !== "content";
    };

    const formatCount = (value) => {
      const number = Number(value);
      return Number.isFinite(number) ? number.toLocaleString("id-ID") : "—";
    };

    const formatActive = (value) => {
      if (!value) return "Belum ada data";
      const date = new Date(Number(value) * 1000);
      if (Number.isNaN(date.getTime())) return "Belum ada data";
      return `${dateFormat.format(date)} WIB`;
    };

    const formatCountry = (value) => {
      const code = String(value || "").toUpperCase();
      return COUNTRIES[code] || code || "—";
    };

    const timeoutSignal = () => {
      try {
        return AbortSignal.timeout(10000);
      } catch {
        return undefined;
      }
    };

    const requestProfile = async () => {
      let lastError = null;

      for (const source of [PROXY_URL, API_URL]) {
        try {
          const response = await fetch(source, {
            headers: { Accept: "application/json" },
            cache: "no-store",
            signal: timeoutSignal(),
          });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const payload = await response.json();
          if (!payload || payload.code !== 0 || !payload.data) {
            throw new Error("Profil tidak tersedia");
          }
          return payload.data;
        } catch (error) {
          lastError = error;
        }
      }

      throw lastError || new Error("Gagal memuat profil");
    };

    const showInitial = () => {
      profileImage.hidden = true;
      profileImage.removeAttribute("src");
      profileImage.dataset.source = "";
      profileInitial.hidden = false;
    };

    const setProfileImage = (url, nick) => {
      const source = typeof url === "string" ? url.trim() : "";
      profileImage.alt = `Foto profil ${nick}`;

      if (!source) {
        showInitial();
        return;
      }

      if (
        profileImage.dataset.source === source &&
        profileImage.complete &&
        profileImage.naturalWidth > 0
      ) {
        profileImage.hidden = false;
        profileInitial.hidden = true;
        return;
      }

      const weserv = `https://images.weserv.nl/?url=${encodeURIComponent(
        source.replace(/^https?:\/\//i, "")
      )}&w=320&h=320&fit=cover`;
      const candidates =
        window.location.protocol === "https:" ? [weserv] : [source, weserv];

      profileImage.dataset.source = source;
      profileInitial.hidden = false;
      profileImage.hidden = true;

      let index = 0;
      const attempt = () => {
        if (index >= candidates.length) {
          showInitial();
          return;
        }
        profileImage.src = candidates[index];
        index += 1;
      };

      profileImage.onload = () => {
        profileImage.hidden = false;
        profileInitial.hidden = true;
      };
      profileImage.onerror = attempt;
      attempt();
    };

    const renderProfile = (data) => {
      const nick =
        String(data.nick || "Host Mini World")
          .replace(/[\r\n\t]+/g, " ")
          .trim() || "Host Mini World";
      const initial =
        nick.replace(/[^A-Za-z0-9]/g, "").charAt(0).toUpperCase() || "H";
      const online = Boolean(data.online);

      setText(nickText, nick);
      setText(profileInitial, initial);
      setText(friendsText, formatCount(data.relation?.friend));
      setText(followersText, formatCount(data.relation?.follower));
      setText(followingText, formatCount(data.relation?.following));
      setText(countryText, formatCountry(data.country));
      setText(activeText, formatActive(data.last_active));
      setText(onlineText, online ? "Online sekarang" : "Offline");

      profileStatus.classList.toggle("is-online", online);
      setProfileImage(data.header, nick);
      setState("content");
    };

    const loadProfile = async () => {
      const token = ++activeRequest;

      if (!profileCache) setState("loading");

      try {
        const data = await requestProfile();
        if (token !== activeRequest) return;
        profileCache = data;
        renderProfile(data);
      } catch {
        if (token !== activeRequest) return;
        if (!profileCache) setState("error");
      }
    };

    const openProfile = () => {
      if (profileModal.open) return;
      profileModal.showModal();
      document.body.classList.add("is-locked");

      if (profileCache) {
        renderProfile(profileCache);
      } else {
        setState("loading");
      }

      loadProfile();
    };

    profileTrigger.addEventListener("click", openProfile);

    const closeProfile = () => {
      if (profileModal.open) profileModal.close();
      document.body.classList.remove("is-locked");
      activeRequest += 1;
      profileTrigger.focus({ preventScroll: true });
    };

    profileClose?.addEventListener("click", closeProfile);

    profileModal.addEventListener("click", (event) => {
      if (event.target === profileModal) closeProfile();
    });

    profileModal.addEventListener("cancel", (event) => {
      event.preventDefault();
      closeProfile();
    });

    profileModal.addEventListener("close", () => {
      document.body.classList.remove("is-locked");
      activeRequest += 1;
      profileTrigger.focus({ preventScroll: true });
    });

    profileRetry?.addEventListener("click", () => {
      profileCache = null;
      setState("loading");
      loadProfile();
    });
  }

  /* ---------- registration & roster ---------- */
  const registerForm = document.querySelector("[data-register-form]");
  const registerInput = document.querySelector("#uid-input");
  const registerSubmit = document.querySelector("[data-register-submit]");
  const registerSubmitText = document.querySelector("[data-register-submit-text]");
  const registerError = document.querySelector("[data-register-error]");
  const registerResult = document.querySelector("[data-register-result]");
  const registerResultKicker = document.querySelector("[data-register-result-kicker]");
  const registerName = document.querySelector("[data-register-name]");
  const registerUid = document.querySelector("[data-register-uid]");
  const registerCountry = document.querySelector("[data-register-country]");
  const registerDuplicate = document.querySelector("[data-register-duplicate]");
  const registerCount = document.querySelector("[data-register-count]");

  const rosterModal = document.querySelector("#roster-modal");
  const rosterOpenButton = document.querySelector("[data-roster-open]");
  const rosterCloseButton = document.querySelector("[data-roster-close]");
  const rosterRefreshButton = document.querySelector("[data-roster-refresh]");
  const rosterRetryButton = document.querySelector("[data-roster-retry]");
  const rosterTotal = document.querySelector("[data-roster-total]");
  const rosterLoading = document.querySelector("[data-roster-loading]");
  const rosterError = document.querySelector("[data-roster-error]");
  const rosterEmpty = document.querySelector("[data-roster-empty]");
  const rosterList = document.querySelector("[data-roster-list]");
  const rosterFoot = document.querySelector("[data-roster-foot]");

  const COUNTRY_FALLBACK = {
    ID: "Indonesia",
    MY: "Malaysia",
    SG: "Singapura",
    TH: "Thailand",
    PH: "Filipina",
    VN: "Vietnam",
    BN: "Brunei Darussalam",
  };
  const regionNames = (() => {
    try {
      return new Intl.DisplayNames(["id"], { type: "region" });
    } catch {
      return null;
    }
  })();
  const numberFormat = new Intl.NumberFormat("id-ID");
  const rosterCache = { entries: null, total: 0 };
  let rosterRequest = 0;
  let rosterTrigger = null;

  function apiTimeout() {
    try {
      return AbortSignal.timeout(12000);
    } catch {
      return undefined;
    }
  }

  function countryName(value) {
    const code = String(value || "").trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(code)) return "Belum tercatat";
    if (COUNTRY_FALLBACK[code]) return COUNTRY_FALLBACK[code];

    try {
      const name = regionNames?.of(code);
      if (name && name !== code) return name;
    } catch {
      // fall through to the code
    }

    return code;
  }

  function countryLabel(value) {
    const code = String(value || "").trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(code)) return "Belum tercatat";
    return `${code} · ${countryName(code)}`;
  }

  function setRegisterCount(value) {
    if (!registerCount) return;
    const number = Number(value);
    registerCount.textContent =
      Number.isFinite(number) && number >= 0 ? numberFormat.format(number) : "—";
  }

  function setRegisterError(message) {
    if (!registerError) return;
    registerError.textContent = message || "";
    registerError.hidden = !message;
  }

  function setRegisterLoading(loading) {
    if (registerSubmit) {
      registerSubmit.disabled = loading;
      registerSubmit.setAttribute("aria-busy", loading ? "true" : "false");
    }
    if (registerSubmitText) {
      registerSubmitText.textContent = loading
        ? "Lagi ngecek UID..."
        : "Daftar Sekarang";
    }
  }

  function renderRegisterResult(entry, duplicate) {
    if (!registerResult) return;

    if (registerResultKicker) {
      registerResultKicker.textContent = duplicate
        ? "Kamu udah terdaftar"
        : "Kamu udah masuk daftar";
    }
    if (registerName) registerName.textContent = entry.nick || "Pemain Mini World";
    if (registerUid) registerUid.textContent = entry.uid;
    if (registerCountry) {
      registerCountry.textContent = countryLabel(entry.country);
    }
    if (registerDuplicate) registerDuplicate.hidden = !duplicate;

    registerResult.hidden = false;
  }

  async function refreshRegistrationCount() {
    try {
      const response = await fetch("/api/registrations", {
        headers: { Accept: "application/json" },
        cache: "no-store",
        signal: apiTimeout(),
      });
      if (!response.ok) return;

      const payload = await response.json();
      if (!payload || !payload.ok) return;

      setRegisterCount(payload.total);

      if (Array.isArray(payload.entries)) {
        rosterCache.entries = payload.entries;
        rosterCache.total = payload.total;
      }
    } catch {
      // Static hosting has no registration API; leave the count empty.
    }
  }

  if (registerForm && registerInput) {
    registerInput.addEventListener("input", () => setRegisterError(""));

    registerForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      const raw = registerInput.value.trim();
      const uid = raw.replace(/[\s-]/g, "");

      if (!/^\d{5,12}$/.test(uid)) {
        setRegisterError("UID-nya isinya angka aja, 5 sampai 12 digit.");
        registerInput.focus();
        return;
      }

      setRegisterError("");
      registerResult && (registerResult.hidden = true);
      setRegisterLoading(true);

      try {
        const response = await fetch("/api/register", {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ uid }),
          cache: "no-store",
          signal: apiTimeout(),
        });

        let payload = null;
        try {
          payload = await response.json();
        } catch {
          payload = null;
        }

        if (!response.ok) {
          throw new Error(
            payload?.error || "Gagal daftar. Coba lagi ya."
          );
        }

        if (!payload || !payload.ok || !payload.entry) {
          throw new Error("Gagal daftar. Coba lagi ya.");
        }

        registerInput.value = payload.entry.uid;
        renderRegisterResult(payload.entry, Boolean(payload.duplicate));
        setRegisterCount(payload.total);
        rosterCache.entries = null;
        rosterCache.total = payload.total;
      } catch (error) {
        const timedOut =
          error?.name === "TimeoutError" || error?.name === "AbortError";
        const message =
          timedOut
            ? "Ngecek UID-nya kelamaan. Coba lagi ya."
            : error?.message && !/failed to fetch|networkerror|load failed/i.test(error.message)
              ? error.message
              : "Gagal daftar. Coba lagi ya.";
        setRegisterError(message);
      } finally {
        setRegisterLoading(false);
      }
    });
  }

  function setRosterState(state) {
    if (rosterLoading) rosterLoading.hidden = state !== "loading";
    if (rosterError) rosterError.hidden = state !== "error";
    if (rosterEmpty) rosterEmpty.hidden = state !== "empty";
    if (rosterList) rosterList.hidden = state !== "list";
    if (rosterFoot) rosterFoot.hidden = state !== "list";
  }

  function buildRosterRow(entry, index) {
    const row = document.createElement("li");
    row.className = "roster__row";

    const number = document.createElement("span");
    number.className = "roster__index";
    number.textContent = String(index + 1).padStart(2, "0");
    number.setAttribute("aria-hidden", "true");

    const code = String(entry.country || "").trim().toUpperCase();
    const validCode = /^[A-Z]{2}$/.test(code);

    const badge = document.createElement("span");
    badge.className = "roster__badge";
    badge.textContent = validCode ? code : "—";
    badge.title = countryName(code);
    badge.setAttribute("aria-hidden", "true");

    const person = document.createElement("span");
    person.className = "roster__person";

    const name = document.createElement("span");
    name.className = "roster__name";
    name.textContent = entry.nick || "Pemain Mini World";

    const country = document.createElement("span");
    country.className = "roster__country";
    country.textContent = countryName(code);

    person.append(name, country);

    const uid = document.createElement("span");
    uid.className = "roster__uid";
    uid.textContent = entry.uid;

    row.append(number, badge, person, uid);
    return row;
  }

  function renderRoster(entries) {
    if (!rosterList) return;

    const fragment = document.createDocumentFragment();
    entries.forEach((entry, index) => {
      fragment.append(buildRosterRow(entry, index));
    });
    rosterList.replaceChildren(fragment);
    setRosterState(entries.length ? "list" : "empty");

    if (rosterTotal) {
      rosterTotal.textContent = numberFormat.format(entries.length);
    }
  }

  async function loadRoster({ force = false } = {}) {
    if (!rosterModal) return;

    const hasCache = Array.isArray(rosterCache.entries);
    if (!hasCache || force) setRosterState("loading");

    const token = ++rosterRequest;

    try {
      const response = await fetch("/api/registrations", {
        headers: { Accept: "application/json" },
        cache: "no-store",
        signal: apiTimeout(),
      });

      let payload = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }

      if (!response.ok || !payload || !payload.ok || !Array.isArray(payload.entries)) {
        throw new Error("Daftar pendaftar tidak tersedia");
      }

      if (token !== rosterRequest) return;

      rosterCache.entries = payload.entries;
      rosterCache.total = payload.total;
      setRegisterCount(payload.total);
      renderRoster(payload.entries);
    } catch {
      if (token !== rosterRequest) return;

      if (hasCache) {
        renderRoster(rosterCache.entries);
      } else {
        setRosterState("error");
      }
    }
  }

  if (rosterModal && rosterOpenButton && typeof rosterModal.showModal === "function") {
    const releaseRoster = () => {
      document.body.classList.remove("is-locked");
      rosterRequest += 1;
      (rosterTrigger || rosterOpenButton).focus({ preventScroll: true });
    };

    const closeRoster = () => {
      if (rosterModal.open) rosterModal.close();
      releaseRoster();
    };

    rosterOpenButton.addEventListener("click", () => {
      if (rosterModal.open) return;

      rosterTrigger = rosterOpenButton;
      rosterModal.showModal();
      document.body.classList.add("is-locked");

      if (Array.isArray(rosterCache.entries)) {
        renderRoster(rosterCache.entries);
      } else {
        setRosterState("loading");
      }

      rosterCloseButton?.focus({ preventScroll: true });
      loadRoster();
    });

    rosterCloseButton?.addEventListener("click", closeRoster);

    rosterModal.addEventListener("click", (event) => {
      if (event.target === rosterModal) closeRoster();
    });

    rosterModal.addEventListener("cancel", (event) => {
      event.preventDefault();
      closeRoster();
    });

    rosterModal.addEventListener("close", releaseRoster);

    rosterRefreshButton?.addEventListener("click", () => loadRoster({ force: true }));
    rosterRetryButton?.addEventListener("click", () => loadRoster({ force: true }));
  }

  refreshRegistrationCount();
})();
