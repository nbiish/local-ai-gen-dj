"use strict";

// Live Local AI Gen DJ frontend controller.
// Renders all untrusted/model text exclusively via textContent (zero innerHTML).

const state = {
  settingsPayload: null,
  schemas: [],
  schemaById: new Map(),
  discovery: null,
  tracks: [],
  dates: [],
  allTags: [],
  currentPlaylist: "",
  currentPlaylistTracks: [],
  currentTrack: null,
  currentTrackIndex: -1,
  inspectedTrack: null,
  openTagEditorTrackId: null,
  isGenerating: false,
  runTimerHandle: null,
  activeJobId: null,
  activeJobStartedMs: 0,
  activeJobStageLabel: "",
  jobPollHandle: null,
  lastAppliedDraftJobId: null,
  knownJobs: [],
  knownCompletedJobIds: new Set(),
  dismissedFailedJobIds: new Set(),
  userPinnedLlmId: "",
  queueSyncHandle: null,
  activeDraft: null,
  isDraftingNextSong: false,
};

const el = (id) => document.getElementById(id);

function clearNode(node) {
  while (node.firstChild) {
    node.removeChild(node.firstChild);
  }
}

function makeEl(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

async function apiJson(path, options = {}) {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  let payload = null;
  try {
    payload = await res.json();
  } catch {
    payload = { error: `HTTP ${res.status}` };
  }
  if (!res.ok) {
    throw new Error(payload?.error || `Request failed with HTTP ${res.status}`);
  }
  return payload;
}

function formatSeconds(sec) {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const total = Math.floor(sec);
  const mins = Math.floor(total / 60);
  const rem = total % 60;
  return `${mins}:${String(rem).padStart(2, "0")}`;
}

function encodeModelValue(instance, id) {
  return JSON.stringify({ instance: instance || "", id: id || "" });
}

function decodeModelValue(raw) {
  if (!raw) return { instance: "", id: "" };
  try {
    const parsed = JSON.parse(raw);
    return { instance: parsed.instance || "", id: parsed.id || "" };
  } catch {
    return { instance: "", id: raw };
  }
}

function resolveSchemaForModelId(modelId) {
  const lower = (modelId || "").toLowerCase();
  let key = "generic_music";
  if (lower.includes("ace-music") || lower.includes("acemusic")) key = "ace_music_v1";
  else if (lower.includes("ace-step") || lower.includes("acestep")) key = "ace_step_1_5";
  else if (lower.includes("minimax-music") || lower.includes("minimax_music")) key = "minimax_music3";
  else if (lower.includes("yue2") || lower.includes("yue-") || lower.includes("/yue")) key = "yue2";
  else if (lower.includes("heartmula")) key = "heartmula";
  else if (lower.includes("controlfoley")) key = "controlfoley";
  else if (lower.includes("midasheng")) key = "midashenglm_gen";
  else if (lower.includes("stable-audio") || lower.includes("stable_audio")) key = "stable_audio_3";
  return state.schemaById.get(key) || state.schemas[0] || null;
}

// --- Settings & Mode ---

function renderConnectionModeButtons(mode) {
  document.querySelectorAll(".mode-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mode === mode);
  });
}

function renderInstanceStatus() {
  const container = el("instanceStatusPills");
  const banner = el("connectionBanner");
  clearNode(container);
  banner.className = "banner hidden";
  banner.textContent = "";

  if (!state.discovery) return;

  const warnings = [];
  for (const probe of state.discovery.instances) {
    const pill = makeEl("span", "status-pill");
    const dot = makeEl("span", "dot");
    pill.appendChild(dot);

    const label = probe.instance.toUpperCase();
    if (!probe.enabled) {
      pill.classList.add("idle");
      pill.appendChild(document.createTextNode(`${label}: off`));
    } else if (probe.reachable) {
      pill.classList.add("online");
      const hintLow = (probe.hint || "").toLowerCase();
      const verb = hintLow.includes("rendering")
        ? "rendering"
        : hintLow.includes("cached models")
          ? "online (cached)"
          : "online";
      pill.appendChild(
        document.createTextNode(
          `${label}: ${verb} (${probe.loaded_music_count} music, ${probe.loaded_llm_count} LLM loaded)`
        )
      );
    } else {
      pill.classList.add("offline");
      pill.appendChild(document.createTextNode(`${label}: unreachable`));
      warnings.push(`${label} (${probe.url || "unset"}): ${probe.error}. ${probe.hint}`);
    }
    container.appendChild(pill);
  }

  if (warnings.length > 0) {
    banner.className = "banner banner-warn";
    banner.textContent = warnings.join("  |  ");
  }
}

function renderActiveRouteBadges() {
  const row = el("activeRouteBadges");
  clearNode(row);
  const musicPick = decodeModelValue(el("musicModelSelect").value);
  const llmPick = decodeModelValue(el("llmModelSelect").value);

  if (musicPick.id) {
    row.appendChild(
      makeEl(
        "span",
        "route-badge",
        `Music → ${(musicPick.instance || state.settingsPayload?.settings?.connection_mode || "lan").toUpperCase()}`
      )
    );
  }
  if (llmPick.id) {
    row.appendChild(
      makeEl(
        "span",
        "route-badge",
        `LLM → ${(llmPick.instance || state.settingsPayload?.settings?.connection_mode || "lan").toUpperCase()}`
      )
    );
  }
}

function populateModelDropdowns() {
  const musicSelect = el("musicModelSelect");
  const llmSelect = el("llmModelSelect");
  const prevMusic = decodeModelValue(musicSelect.value);
  const prevLlm = decodeModelValue(llmSelect.value);

  clearNode(musicSelect);
  clearNode(llmSelect);

  const disc = state.discovery;
  const musicModels = disc?.music_models || [];
  const llmModels = disc?.llm_models || [];

  // Populate detected music models (loaded first)
  if (musicModels.length > 0) {
    const loadedGroup = document.createElement("optgroup");
    loadedGroup.label = "Detected in Unsloth (Loaded First)";
    for (const m of musicModels) {
      const opt = document.createElement("option");
      opt.value = encodeModelValue(m.instance, m.id);
      const status = m.loaded ? "● LOADED" : "○ available";
      opt.textContent = `${status} [${m.instance.toUpperCase()}] ${m.display_name || m.id}`;
      loadedGroup.appendChild(opt);
    }
    musicSelect.appendChild(loadedGroup);
  } else if (prevMusic.id && prevMusic.instance) {
    // Preserve previous real Unsloth music selection across transient discovery glitches
    const keptGroup = document.createElement("optgroup");
    keptGroup.label = "Last Detected Music Model";
    const opt = document.createElement("option");
    opt.value = encodeModelValue(prevMusic.instance, prevMusic.id);
    opt.textContent = `○ cached [${prevMusic.instance.toUpperCase()}] ${prevMusic.id}`;
    keptGroup.appendChild(opt);
    musicSelect.appendChild(keptGroup);
  }

  // Always offer researched HuggingFace schema profiles as reference/fallback picks
  const knownGroup = document.createElement("optgroup");
  knownGroup.label = "HuggingFace Music Model Profiles";
  for (const s of state.schemas) {
    if (s.id === "generic_music") continue;
    const alreadyListed = musicModels.some((m) => m.schema_id === s.id);
    if (!alreadyListed) {
      const opt = document.createElement("option");
      opt.value = encodeModelValue("", s.hf_reference);
      opt.textContent = `[Profile] ${s.display_name} (${s.hf_reference})`;
      knownGroup.appendChild(opt);
    }
  }
  if (knownGroup.childNodes.length > 0) {
    musicSelect.appendChild(knownGroup);
  }

  // Choose initial music model
  const targetMusicVal =
    (prevMusic.id &&
      Array.from(musicSelect.options).find((o) => decodeModelValue(o.value).id === prevMusic.id)?.value) ||
    (disc?.recommended_music_model &&
      encodeModelValue(disc.recommended_music_instance, disc.recommended_music_model)) ||
    musicSelect.options[0]?.value ||
    "";
  if (targetMusicVal) musicSelect.value = targetMusicVal;

  const loadedMusicCount = musicModels.filter((m) => m.loaded).length;
  const musicBadge = el("musicModelBadge");
  musicBadge.textContent = loadedMusicCount > 0 ? `${loadedMusicCount} loaded` : `${musicModels.length} detected`;
  musicBadge.className = `field-tag ${loadedMusicCount > 0 ? "ok" : "warn"}`;

  // Populate LLM dropdown
  const noneOpt = document.createElement("option");
  noneOpt.value = encodeModelValue("", "");
  noneOpt.textContent = "(None — use direct Style/Lyrics + fallback title)";
  llmSelect.appendChild(noneOpt);

  if (llmModels.length > 0) {
    const llmGroup = document.createElement("optgroup");
    llmGroup.label = "Detected LLMs in Unsloth (Loaded First)";
    for (const m of llmModels) {
      const opt = document.createElement("option");
      opt.value = encodeModelValue(m.instance, m.id);
      const status = m.loaded ? "● LOADED" : "○ available";
      const quantTag = m.quant ? ` (${m.quant})` : "";
      opt.textContent = `${status} [${m.instance.toUpperCase()}] ${m.display_name || m.id}${quantTag}`;
      llmGroup.appendChild(opt);
    }
    llmSelect.appendChild(llmGroup);
  } else if (prevLlm.id) {
    // Preserve previous real LLM selection across transient discovery timeouts
    const keptLlmGroup = document.createElement("optgroup");
    keptLlmGroup.label = "Last Detected LLM";
    const opt = document.createElement("option");
    opt.value = encodeModelValue(prevLlm.instance, prevLlm.id);
    const instTag = prevLlm.instance ? `[${prevLlm.instance.toUpperCase()}] ` : "";
    opt.textContent = `○ cached ${instTag}${prevLlm.id}`;
    keptLlmGroup.appendChild(opt);
    llmSelect.appendChild(keptLlmGroup);
  }

  // Auto-upgrade from an unloaded fallback LLM to a ● LOADED LLM unless user explicitly pinned another model
  const prevLlmModel = prevLlm.id ? llmModels.find((m) => m.id === prevLlm.id) : null;
  const loadedLlm = llmModels.find((m) => m.loaded);
  const shouldPreferLoaded =
    loadedLlm && (!prevLlmModel || (!prevLlmModel.loaded && state.userPinnedLlmId !== prevLlm.id));

  const targetLlmVal =
    (shouldPreferLoaded && encodeModelValue(loadedLlm.instance, loadedLlm.id)) ||
    (prevLlm.id &&
      Array.from(llmSelect.options).find((o) => decodeModelValue(o.value).id === prevLlm.id)?.value) ||
    (disc?.recommended_llm_model &&
      encodeModelValue(disc.recommended_llm_instance, disc.recommended_llm_model)) ||
    noneOpt.value;
  llmSelect.value = targetLlmVal;

  const loadedLlmCount = llmModels.filter((m) => m.loaded).length;
  const llmBadge = el("llmModelBadge");
  llmBadge.textContent = loadedLlmCount > 0 ? `${loadedLlmCount} loaded` : `${llmModels.length} available`;
  llmBadge.className = `field-tag ${loadedLlmCount > 0 ? "ok" : "warn"}`;

  // Persist auto-detected Music/LLM defaults into settings.json when previously unset
  const curSettings = state.settingsPayload?.settings;
  if (
    curSettings &&
    ((musicModels.length > 0 && !curSettings.selected_music_model) ||
      (llmModels.length > 0 && !curSettings.selected_llm_model))
  ) {
    persistSelectedModels();
  }

  updateSchemaInspector();
  renderActiveRouteBadges();
}

function updateSchemaInspector() {
  const picked = decodeModelValue(el("musicModelSelect").value);
  const schema = resolveSchemaForModelId(picked.id);
  if (!schema) return;

  el("schemaName").textContent = schema.display_name;
  el("schemaRef").textContent = schema.hf_reference;
  el("schemaStyleGuide").textContent = schema.style_format_guide;
  el("schemaLyricsGuide").textContent = schema.lyrics_format_guide;

  const meta = el("schemaMetaBadges");
  clearNode(meta);
  const chips = [
    `Mode: ${schema.default_mode}`,
    `Lyrics: ${schema.lyrics_policy}`,
    `Instrumental: ${schema.instrumental_policy}`,
    `Section tags: ${schema.section_case}`,
    schema.self_ending
      ? `Duration: self-ending (up to ${schema.max_duration_s}s)`
      : `Duration: ${schema.min_duration_s}–${schema.max_duration_s}s`,
  ];
  for (const text of chips) {
    meta.appendChild(makeEl("span", "schema-chip", text));
  }

  // Clamp duration input to model bounds
  const durRange = el("durationRange");
  const durNum = el("durationInput");
  durRange.min = String(schema.min_duration_s);
  durRange.max = String(Math.min(schema.max_duration_s, 360));
  durNum.min = String(schema.min_duration_s);
  durNum.max = String(schema.max_duration_s);
  el("durationHint").textContent = schema.self_ending
    ? `Self-ending model (up to ${schema.max_duration_s}s)`
    : `Model range: ${schema.min_duration_s}–${schema.max_duration_s}s`;

  // Sync instrumental toggle lock & +Section button for instrumental-only models
  const instToggle = el("instrumentalToggle");
  const lyricsBox = el("lyricsInput");
  const sectionBtn = el("sectionMenuBtn");
  if (schema.lyrics_policy === "unused") {
    instToggle.checked = true;
    instToggle.disabled = true;
    lyricsBox.disabled = true;
    if (sectionBtn) sectionBtn.disabled = true;
    closeSectionMenu();
    el("instrumentalHint").textContent = `${schema.display_name} is instrumental/SFX-only (lyrics unused).`;
    el("lyricsFormatHint").textContent = "Unused by this model";
  } else {
    instToggle.disabled = false;
    lyricsBox.disabled = false;
    if (sectionBtn) sectionBtn.disabled = false;
    el("instrumentalHint").textContent =
      schema.instrumental_policy === "never"
        ? `Strict instrumental uses non-vocal tags only (${schema.instrumental_lyrics.replace(/\n/g, " ")})`
        : "Strict non-lyric mode: omits all lyrics from the music model even if General Prompt alludes to lyrics.";
    el("lyricsFormatHint").textContent =
      schema.section_case === "lower"
        ? "Lowercase tags: [verse], [chorus], [bridge]"
        : "Title-Case tags: [Verse], [Chorus], [Bridge]";
  }
  renderSectionMenuItems(schema);
}

// --- Lyrics + Section Popover Menu ---

const LYRIC_SECTIONS = [
  { label: "Intro", lower: "[intro]", title: "[Intro]" },
  { label: "Verse", lower: "[verse]", title: "[Verse]" },
  { label: "Pre-chorus", lower: "[pre-chorus]", title: "[Pre-Chorus]" },
  { label: "Chorus", lower: "[chorus]", title: "[Chorus]" },
  { label: "Bridge", lower: "[bridge]", title: "[Bridge]" },
  { label: "Outro", lower: "[outro]", title: "[Outro]" },
];

function closeSectionMenu() {
  const menu = el("sectionMenu");
  const btn = el("sectionMenuBtn");
  if (menu) menu.classList.add("hidden");
  if (btn) btn.setAttribute("aria-expanded", "false");
}

function sectionLabelFromTag(rawTag) {
  const clean = String(rawTag || "").trim();
  if (!clean) return "";
  return clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
}

function renderSectionMenuItems(schema) {
  const menu = el("sectionMenu");
  if (!menu) return;
  clearNode(menu);
  const schemaSections = Array.isArray(schema?.sections) && schema.sections.length > 0 ? schema.sections : null;
  const entries = schemaSections
    ? schemaSections.map((raw) => ({ label: sectionLabelFromTag(raw), tagText: `[${raw}]` }))
    : LYRIC_SECTIONS.map((sec) => ({
        label: sec.label,
        tagText: schema?.section_case === "lower" ? sec.lower : sec.title,
      }));
  for (const sec of entries) {
    const item = makeEl("button", "section-menu-item");
    item.type = "button";
    item.setAttribute("role", "menuitem");
    item.appendChild(makeEl("span", "", sec.label));
    item.appendChild(makeEl("span", "section-menu-tag", sec.tagText));
    item.addEventListener("click", () => {
      insertLyricSectionTag(sec.tagText);
      closeSectionMenu();
    });
    menu.appendChild(item);
  }
}

function insertLyricSectionTag(tagText) {
  const box = el("lyricsInput");
  if (!box || box.disabled) return;
  const instToggle = el("instrumentalToggle");
  if (instToggle && !instToggle.disabled && instToggle.checked) {
    instToggle.checked = false;
  }

  const val = box.value || "";
  const start = Number.isInteger(box.selectionStart) ? box.selectionStart : val.length;
  const end = Number.isInteger(box.selectionEnd) ? box.selectionEnd : val.length;
  const before = val.slice(0, start);
  const after = val.slice(end);

  let prefix = "";
  if (before.length > 0) {
    if (before.endsWith("\n\n")) prefix = "";
    else if (before.endsWith("\n")) prefix = "\n";
    else prefix = "\n\n";
  }
  const insertion = `${prefix}${tagText}\n`;
  box.value = `${before}${insertion}${after}`;
  const cursorPos = before.length + insertion.length;
  box.focus();
  box.setSelectionRange(cursorPos, cursorPos);
  updateGenerateButtonLabel();
}

// --- Settings Modal ---

function openSettingsModal() {
  if (!state.settingsPayload) return;
  const p = state.settingsPayload;
  const s = p.settings;

  el("settingsConnectionMode").value = s.connection_mode || "lan";
  el("settingsLanUrl").value = s.lan_url || "";
  el("settingsLanSecretVar").value = s.lan_secret_var || "";
  el("settingsLocalUrl").value = s.local_url || p.local_default_url;
  el("settingsLocalSecretVar").value = s.local_secret_var || "";
  el("localDefaultCode").textContent = p.local_default_url;
  el("settingsMusicTarget").value = s.music_target || "lan";
  el("settingsLlmTarget").value = s.llm_target || "local";
  el("settingsOutputDir").value = s.output_dir || "outputs";
  el("settingsDefaultDuration").value = String(s.default_duration_s || 30);

  // Populate SSH discovered LAN host picker
  const sshSel = el("sshCandidateSelect");
  clearNode(sshSel);
  sshSel.appendChild(makeEl("option", "", "Select an SSH-discovered host to fill LAN URL..."));
  for (const c of p.ssh_candidates || []) {
    const opt = document.createElement("option");
    opt.value = c.suggested_url;
    const pref = c.is_preferred ? " ★" : "";
    opt.textContent = `${c.alias}${pref} → ${c.suggested_url}`;
    sshSel.appendChild(opt);
  }

  // Populate pqc-secrets variable names datalist (names ONLY, never values)
  const dl = el("pqcSecretNamesList");
  clearNode(dl);
  for (const name of p.secret_names || []) {
    const opt = document.createElement("option");
    opt.value = name;
    dl.appendChild(opt);
  }

  updateSecretBadge(el("settingsLanKeyBadge"), p.lan_secret_status);
  updateSecretBadge(el("settingsLocalKeyBadge"), p.local_secret_status);
  el("settingsErrorBanner").className = "banner banner-error hidden";
  el("settingsErrorBanner").textContent = "";

  el("settingsModal").showModal();
}

function updateSecretBadge(node, status) {
  if (!status) {
    node.textContent = "unknown";
    node.className = "field-tag";
    return;
  }
  if (status.keyless) {
    node.textContent = "keyless (no token)";
    node.className = "field-tag warn";
  } else if (status.available) {
    node.textContent = `pqc ok: ${status.var_name}`;
    node.className = "field-tag ok";
  } else {
    node.textContent = status.error || `missing: ${status.var_name}`;
    node.className = "field-tag err";
  }
}

async function saveSettings(newSettings) {
  const saved = await apiJson("/api/settings", {
    method: "POST",
    body: JSON.stringify(newSettings),
  });
  state.settingsPayload = saved;
  renderConnectionModeButtons(saved.settings.connection_mode);
  return saved;
}

async function quickSwitchMode(mode) {
  if (!state.settingsPayload) return;
  const next = { ...state.settingsPayload.settings, connection_mode: mode };
  renderConnectionModeButtons(mode);
  try {
    await saveSettings(next);
    await refreshModels();
  } catch (err) {
    showRunError(err.message);
  }
}

// --- Generation & LLM Drafting ---

function showRunStatus(msg, isError = false) {
  const node = el("runStatus");
  node.textContent = msg;
  node.style.color = isError ? "var(--red)" : "var(--cyan)";
}

function showRunError(msg) {
  showRunStatus(`Error: ${msg}`, true);
}

function setBusy(busy, label = "", showCancel = false, startedMs = null) {
  state.isGenerating = busy;
  // Never lock out Prepare & Queue when a render is running; update button label cleanly instead
  updateGenerateButtonLabel();
  el("draftBtn").disabled = (busy && !showCancel) || state.isDraftingNextSong;
  const cancelBtn = el("cancelJobBtn");
  if (cancelBtn) {
    cancelBtn.classList.toggle("hidden", !(busy && showCancel));
    cancelBtn.disabled = false;
  }
  if (state.runTimerHandle) {
    clearInterval(state.runTimerHandle);
    state.runTimerHandle = null;
  }
  if (busy) {
    state.activeJobStartedMs = startedMs || Date.now();
    state.activeJobStageLabel = label;
    const renderTick = () => {
      const elapsed = Math.max(0, Math.floor((Date.now() - state.activeJobStartedMs) / 1000));
      const draftPrefix = state.isDraftingNextSong ? "Drafting next song Style & Lyrics... · " : "";
      showRunStatus(`${draftPrefix}${state.activeJobStageLabel} (${elapsed}s)...`);
      renderJobQueuePanel();
    };
    renderTick();
    state.runTimerHandle = setInterval(renderTick, 1000);
  } else {
    state.activeJobStageLabel = "";
  }
}

function activeNonTerminalJobs() {
  return (state.knownJobs || []).filter((j) => !isTerminalJobStatus(j.status));
}

function isDraftReadyForGenerate() {
  if (!state.activeDraft) return false;
  const styleVal = el("styleInput")?.value.trim() || "";
  const lyricsVal = el("lyricsInput")?.value.trim() || "";
  const instrumentalOn = Boolean(el("instrumentalToggle")?.checked);
  return Boolean(styleVal && (instrumentalOn || lyricsVal));
}

function clearActiveDraft() {
  if (!state.activeDraft) return;
  state.activeDraft = null;
  updateGenerateButtonLabel();
}

function updateGenerateButtonLabel() {
  const btn = el("generateBtn");
  if (!btn) return;
  const active = activeNonTerminalJobs();
  const usingDraft = isDraftReadyForGenerate();
  if (active.length >= 4) {
    btn.disabled = true;
    btn.textContent = "Queue Full (4/4)";
  } else if (active.length > 0) {
    btn.disabled = false;
    btn.textContent = usingDraft
      ? `Queue Drafted Song (${active.length} active)`
      : `Prepare & Queue Next Song (${active.length} active)`;
  } else {
    btn.disabled = false;
    btn.textContent = usingDraft ? "Generate from Draft" : "Generate Song";
  }
}

function switchToLoadedLlm() {
  const loadedLlm = (state.discovery?.llm_models || []).find((m) => m.loaded);
  if (!loadedLlm) return false;
  const val = encodeModelValue(loadedLlm.instance, loadedLlm.id);
  el("llmModelSelect").value = val;
  state.userPinnedLlmId = loadedLlm.id;
  renderActiveRouteBadges();
  persistSelectedModels();
  showRunStatus(`Switched LLM to loaded model: ${loadedLlm.id}`);
  return true;
}

function renderJobQueuePanel() {
  const panel = el("jobQueuePanel");
  const list = el("jobQueueList");
  const titleEl = el("jobQueueTitle");
  if (!panel || !list) return;

  const active = activeNonTerminalJobs();
  const recentFailed = (state.knownJobs || [])
    .filter((j) => j.status === "failed" && !state.dismissedFailedJobIds.has(j.id))
    .slice(0, 1);

  if (active.length === 0 && recentFailed.length === 0) {
    panel.classList.add("hidden");
    clearNode(list);
    return;
  }

  panel.classList.remove("hidden");
  if (titleEl) {
    titleEl.textContent =
      active.length > 0
        ? `Generation Queue · ${active.length} Active`
        : "Generation Notice";
  }
  clearNode(list);

  // Show active jobs (oldest first so the active GPU render sits on top, followed by queued/prepared tracks)
  const orderedActive = [...active].reverse();
  for (const job of orderedActive) {
    const isGpu = job.status === "generating_audio" || job.status === "saving_track";
    const isWaiting = job.status === "waiting_for_gpu";
    const cardCls = isGpu ? "job-card job-active" : isWaiting ? "job-card job-waiting" : "job-card";
    const card = makeEl("div", cardCls);

    const main = makeEl("div", "job-card-main");
    const top = makeEl("div", "job-card-top");
    const badgeCls = isGpu
      ? "job-badge job-badge-gpu"
      : isWaiting
        ? "job-badge job-badge-queued"
        : "job-badge job-badge-llm";
    const badgeLabel =
      job.status === "generating_audio"
        ? "Rendering GPU"
        : job.status === "saving_track"
          ? "Saving WAV"
          : job.status === "waiting_for_gpu"
            ? "Prepared · Queued"
            : job.status === "drafting_llm"
              ? "Drafting LLM"
              : "Queued";
    top.appendChild(makeEl("span", badgeCls, badgeLabel));
    const displayTitle = job.drafted_title || "Preparing track...";
    const elapsedSec = job.created_unix_ms > 0 ? Math.max(0, Math.floor((Date.now() - job.created_unix_ms) / 1000)) : 0;
    top.appendChild(makeEl("span", "job-card-title", `${displayTitle} (${Math.round(job.duration_s || 30)}s · ${elapsedSec}s)`));
    main.appendChild(top);
    main.appendChild(makeEl("div", "job-card-meta", job.stage_message || job.status));
    card.appendChild(main);

    const actions = makeEl("div", "job-card-actions");
    const cancelBtn = makeEl("button", "btn btn-ghost btn-sm btn-danger", "Cancel");
    cancelBtn.type = "button";
    cancelBtn.addEventListener("click", async () => {
      cancelBtn.disabled = true;
      await cancelJobById(job.id);
    });
    actions.appendChild(cancelBtn);
    card.appendChild(actions);
    list.appendChild(card);
  }

  // Show latest un-dismissed failed job with actionable recovery buttons
  for (const failed of recentFailed) {
    const card = makeEl("div", "job-card job-failed");
    const main = makeEl("div", "job-card-main");
    const top = makeEl("div", "job-card-top");
    top.appendChild(makeEl("span", "job-badge job-badge-failed", "Failed"));
    top.appendChild(makeEl("span", "job-card-title", failed.drafted_title || failed.llm_model || "Generation Failed"));
    main.appendChild(top);
    main.appendChild(makeEl("div", "job-card-meta", failed.error || failed.stage_message));
    card.appendChild(main);

    const actions = makeEl("div", "job-card-actions");
    const isVram409 = (failed.error || "").includes("409") || (failed.error || "").toLowerCase().includes("gpu memory");
    if (isVram409) {
      const hasLoaded = (state.discovery?.llm_models || []).some((m) => m.loaded);
      const fixBtn = makeEl(
        "button",
        "btn btn-secondary btn-sm",
        hasLoaded ? "Switch to Loaded LLM" : "Detect Loaded LLM"
      );
      fixBtn.type = "button";
      fixBtn.addEventListener("click", async () => {
        await refreshModels();
        if (switchToLoadedLlm()) {
          state.dismissedFailedJobIds.add(failed.id);
          renderJobQueuePanel();
        }
      });
      actions.appendChild(fixBtn);
    }
    const dismissBtn = makeEl("button", "btn btn-ghost btn-sm", "Dismiss");
    dismissBtn.type = "button";
    dismissBtn.addEventListener("click", () => {
      state.dismissedFailedJobIds.add(failed.id);
      renderJobQueuePanel();
    });
    actions.appendChild(dismissBtn);
    card.appendChild(actions);
    list.appendChild(card);
  }
}

async function cancelJobById(jobId) {
  try {
    const res = await apiJson(`/api/jobs/${encodeURIComponent(jobId)}/cancel`, {
      method: "POST",
      body: "{}",
    });
    if (state.activeJobId === jobId) {
      await applyJobSnapshot(res.job, false);
    }
    await syncJobsFromServer(false);
  } catch (err) {
    showRunError(err.message);
  }
}

async function syncJobsFromServer(isInitialBoot = false) {
  try {
    const res = await apiJson("/api/jobs");
    const jobs = res.jobs || [];
    const prevCompleted = state.knownCompletedJobIds;
    let newlyCompleted = false;

    for (const j of jobs) {
      if (j.status === "completed") {
        if (!prevCompleted.has(j.id)) {
          prevCompleted.add(j.id);
          if (!isInitialBoot) newlyCompleted = true;
        }
      }
      // On initial boot, mark historical failed jobs dismissed unless they failed in the last 60s
      if (isInitialBoot && j.status === "failed") {
        const ageMs = Date.now() - (j.created_unix_ms || 0);
        if (ageMs > 60_000) {
          state.dismissedFailedJobIds.add(j.id);
        }
      }
    }

    state.knownJobs = jobs;
    updateGenerateButtonLabel();
    renderJobQueuePanel();

    if (newlyCompleted) {
      await Promise.all([refreshTracks(), refreshCurrentPlaylist(), refreshModels()]);
    }

    // Auto-attach active status bar if an active job is running and we aren't already tracking one
    const running = activeNonTerminalJobs();
    if (running.length > 0 && !state.activeJobId) {
      const primary = running.find((j) => j.status === "generating_audio") || running[0];
      startPollingJob(primary, false);
    }
  } catch {
    // Non-fatal periodic sync
  }
}

function startQueueSyncLoop() {
  if (state.queueSyncHandle) clearInterval(state.queueSyncHandle);
  state.queueSyncHandle = setInterval(() => {
    syncJobsFromServer(false);
  }, 3000);
}

function stopJobPolling() {
  if (state.jobPollHandle) {
    clearInterval(state.jobPollHandle);
    state.jobPollHandle = null;
  }
  state.activeJobId = null;
}

function isTerminalJobStatus(status) {
  return status === "completed" || status === "failed" || status === "cancelled";
}

async function applyJobSnapshot(job, autoplayOnComplete) {
  if (!job) return;
  const stageText = job.stage_message || `Status: ${job.status}`;
  state.activeJobStageLabel = stageText;

  // Show live render banner once prepared — never overwrite Style/Lyrics inputs during blind queueing
  // so users can queue additional General Prompt songs or keep editing their next draft uninterrupted.
  if (job.drafted_title && state.lastAppliedDraftJobId !== job.id) {
    state.lastAppliedDraftJobId = job.id;
    const banner = el("draftPreviewBanner");
    banner.className = "banner banner-info";
    const modeNote = job.used_llm_for_draft ? "LLM-drafted" : "using your drafted Style & Lyrics";
    banner.textContent = `Rendering "${job.drafted_title}" (${modeNote}) on ${(job.music_instance || "lan").toUpperCase()} (${job.music_model}) — DJ playback stays live while audio renders.`;
  }

  if (!isTerminalJobStatus(job.status)) {
    return;
  }

  stopJobPolling();
  setBusy(false);

  if (job.status === "completed" && job.track) {
    const t = job.track;
    const warnNote = job.warnings?.length ? ` · Warnings: ${job.warnings.join("; ")}` : "";
    const banner = el("draftPreviewBanner");
    banner.className = "banner banner-info";
    banner.textContent = `Saved "${t.title}" → ${t.date}/${t.folder}/${t.audio_filename}${warnNote}`;
    showRunStatus(`Generated "${t.title}" (${formatSeconds(t.duration_s)})`);

    await Promise.all([refreshTracks(), refreshCurrentPlaylist()]);

    const player = el("audioPlayer");
    const autoDjOn = el("autoplayQueueToggle").checked;
    const inCurrentPlaylist = trackBelongsToCurrentPlaylist(t);
    const isActivelyPlaying = Boolean(state.currentTrack && !player.paused && !player.ended);

    if (inCurrentPlaylist && (autoplayOnComplete || autoDjOn)) {
      if (isActivelyPlaying) {
        // Keep the live DJ song playing smoothly; new song is queued in current_playlist for Auto-DJ!
        showRunStatus(`Generated "${t.title}" — queued in Current Playlist (${currentPlaylistLabel()}) for Auto-DJ.`);
      } else {
        const qIdx = state.currentPlaylistTracks.findIndex((item) => item.id === t.id);
        if (qIdx >= 0) {
          playCurrentPlaylistIndex(qIdx, true);
        }
      }
    }
  } else if (job.status === "cancelled") {
    showRunStatus("Generation cancelled.");
  } else {
    showRunError(job.error || "Song generation failed.");
  }
}

function startPollingJob(job, autoplayOnComplete) {
  stopJobPolling();
  state.activeJobId = job.id;
  state.lastAppliedDraftJobId = null;
  if (job.duration_s) {
    setDurationSeconds(job.duration_s);
  }
  const startedMs = job.created_unix_ms > 0 ? job.created_unix_ms : Date.now();
  setBusy(true, job.stage_message || "Generating song", true, startedMs);
  applyJobSnapshot(job, autoplayOnComplete);

  if (isTerminalJobStatus(job.status)) {
    return;
  }

  state.jobPollHandle = setInterval(async () => {
    if (!state.activeJobId) {
      stopJobPolling();
      return;
    }
    try {
      const res = await apiJson(`/api/jobs/${encodeURIComponent(state.activeJobId)}`);
      await applyJobSnapshot(res.job, autoplayOnComplete);
    } catch (err) {
      stopJobPolling();
      setBusy(false);
      showRunError(err.message);
    }
  }, 1500);
}

async function checkActiveJobs() {
  await syncJobsFromServer(true);
  startQueueSyncLoop();
}

async function handleCancelActiveJob() {
  if (!state.activeJobId) return;
  const cancelBtn = el("cancelJobBtn");
  if (cancelBtn) cancelBtn.disabled = true;
  state.activeJobStageLabel = "Cancelling render on Unsloth";
  await cancelJobById(state.activeJobId);
}

async function persistSelectedModels() {
  if (!state.settingsPayload?.settings) return;
  const musicPick = decodeModelValue(el("musicModelSelect").value);
  const llmPick = decodeModelValue(el("llmModelSelect").value);
  const cur = state.settingsPayload.settings;
  if (cur.selected_music_model === musicPick.id && cur.selected_llm_model === llmPick.id) {
    return;
  }
  const next = {
    ...cur,
    selected_music_model: musicPick.id,
    selected_llm_model: llmPick.id,
  };
  try {
    await saveSettings(next);
  } catch {
    // Best-effort persistence; do not disrupt active studio flow
  }
}

async function handleDraftWithLlm() {
  const musicPick = decodeModelValue(el("musicModelSelect").value);
  const llmPick = decodeModelValue(el("llmModelSelect").value);
  const instrumentalOn = el("instrumentalToggle").checked;
  const payload = {
    general_prompt: el("generalPromptInput").value,
    style: el("styleInput").value,
    lyrics: instrumentalOn ? "" : el("lyricsInput").value,
    instrumental: instrumentalOn,
    music_model: musicPick.id,
    llm_model: llmPick.id,
    llm_instance: llmPick.instance,
    duration_s: Number(el("durationInput").value) || 30,
  };

  const hadActiveJob = Boolean(state.activeJobId);
  el("draftBtn").disabled = true;
  if (!hadActiveJob) {
    setBusy(true, "Drafting Style & Lyrics with LLM");
  } else {
    state.isDraftingNextSong = true;
    const elapsed = Math.max(0, Math.floor((Date.now() - state.activeJobStartedMs) / 1000));
    showRunStatus(`Drafting next song Style & Lyrics... · ${state.activeJobStageLabel} (${elapsed}s)...`);
  }
  el("draftPreviewBanner").className = "banner banner-info hidden";
  try {
    const drafted = await apiJson("/api/draft", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    el("styleInput").value = drafted.style || "";
    el("lyricsInput").value = drafted.instrumental ? (drafted.lyrics || "") : (drafted.lyrics || "");
    el("instrumentalToggle").checked = Boolean(drafted.instrumental);
    state.activeDraft = {
      title: drafted.title || "",
      llmModel: drafted.llm_model || "",
      llmInstance: drafted.llm_instance || "",
      generalPromptSnapshot: el("generalPromptInput").value.trim(),
      instrumental: Boolean(drafted.instrumental),
    };
    const banner = el("draftPreviewBanner");
    banner.className = "banner banner-info";
    banner.textContent = `Draft Ready: "${drafted.title}" (${drafted.notes} via ${drafted.llm_model} [${drafted.llm_instance.toUpperCase()}]) — inspect or edit Style & Lyrics below, then click Generate (will NOT re-run the LLM).`;
    showRunStatus(`Draft ready: "${drafted.title}" — click Generate to queue without re-running the LLM.`);
  } catch (err) {
    showRunError(err.message);
  } finally {
    state.isDraftingNextSong = false;
    el("draftBtn").disabled = false;
    if (!hadActiveJob) {
      setBusy(false);
    } else {
      updateGenerateButtonLabel();
    }
  }
}

async function handleGenerateSong() {
  const musicPick = decodeModelValue(el("musicModelSelect").value);
  const llmPick = decodeModelValue(el("llmModelSelect").value);
  const seedRaw = el("seedInput").value.trim();
  const autoTagRaw = el("autoTagInput")?.value.trim() || "";
  const initialTags = autoTagRaw ? [autoTagRaw] : [];
  const instrumentalOn = el("instrumentalToggle").checked;
  const usingDraft = isDraftReadyForGenerate();
  const payload = {
    general_prompt: el("generalPromptInput").value,
    style: el("styleInput").value,
    lyrics: instrumentalOn ? "" : el("lyricsInput").value,
    title: usingDraft ? (state.activeDraft?.title || "") : "",
    skip_llm_draft: usingDraft,
    instrumental: instrumentalOn,
    music_model: musicPick.id,
    music_instance: musicPick.instance,
    llm_model: llmPick.id,
    llm_instance: llmPick.instance,
    duration_s: Number(el("durationInput").value) || 30,
    seed: seedRaw !== "" && Number.isInteger(Number(seedRaw)) ? Number(seedRaw) : null,
    mode: "",
    tags: initialTags,
  };

  setBusy(true, usingDraft ? "Queuing drafted song (skipping LLM re-draft)" : "Queued song generation", true);
  el("draftPreviewBanner").className = "banner banner-info hidden";
  try {
    const res = await apiJson("/api/jobs/generate", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    startPollingJob(res.job, true);
    await syncJobsFromServer(false);
  } catch (err) {
    setBusy(false);
    showRunError(err.message);
  }
}

// --- Library, Playlist Tags & Decoupled Current Playlist Auto-DJ Deck ---

function currentPlaylistLabel() {
  return state.currentPlaylist ? state.currentPlaylist : "All Songs";
}

function trackBelongsToCurrentPlaylist(track) {
  if (!track) return false;
  if (!state.currentPlaylist) return true;
  const want = state.currentPlaylist.toLowerCase();
  return (track.tags || []).some((t) => t.toLowerCase() === want);
}

function syncTagDropdowns(allTags) {
  state.allTags = allTags || [];

  // Update shared autocomplete datalist for tagging inputs
  const dl = el("playlistTagsList");
  if (dl) {
    clearNode(dl);
    for (const tag of state.allTags) {
      const opt = document.createElement("option");
      opt.value = tag;
      dl.appendChild(opt);
    }
  }

  // Update Library Tag Filter dropdown (independent from Current Playlist!)
  const filterSel = el("tagFilterSelect");
  if (filterSel) {
    const prevFilter = filterSel.value;
    clearNode(filterSel);
    const allOpt = makeEl("option", "", "All Playlists");
    allOpt.value = "";
    filterSel.appendChild(allOpt);
    const untaggedOpt = makeEl("option", "", "Untagged");
    untaggedOpt.value = "__untagged__";
    filterSel.appendChild(untaggedOpt);
    for (const tag of state.allTags) {
      const opt = document.createElement("option");
      opt.value = tag;
      opt.textContent = tag;
      filterSel.appendChild(opt);
    }
    const stillExists = Array.from(filterSel.options).some((o) => o.value === prevFilter);
    filterSel.value = stillExists ? prevFilter : "";
  }

  // Update Bottom Deck Current Playlist selector (specialty Auto-DJ target)
  const deckSel = el("currentPlaylistSelect");
  if (deckSel) {
    clearNode(deckSel);
    const allSongsOpt = makeEl("option", "", "All Songs");
    allSongsOpt.value = "";
    deckSel.appendChild(allSongsOpt);
    for (const tag of state.allTags) {
      const opt = document.createElement("option");
      opt.value = tag;
      opt.textContent = tag;
      deckSel.appendChild(opt);
    }
    if (
      state.currentPlaylist &&
      !Array.from(deckSel.options).some((o) => o.value.toLowerCase() === state.currentPlaylist.toLowerCase())
    ) {
      const customOpt = document.createElement("option");
      customOpt.value = state.currentPlaylist;
      customOpt.textContent = `${state.currentPlaylist} (0)`;
      deckSel.appendChild(customOpt);
    }
    const matchOpt = Array.from(deckSel.options).find(
      (o) => o.value.toLowerCase() === (state.currentPlaylist || "").toLowerCase()
    );
    deckSel.value = matchOpt ? matchOpt.value : "";
  }

  updateLibraryPlaylistBar();
}

function updateLibraryPlaylistBar() {
  const bar = el("libraryPlaylistBar");
  const hint = el("libraryPlaylistHint");
  const btn = el("djThisPlaylistBtn");
  if (!bar || !hint || !btn) return;
  const viewTag = el("tagFilterSelect")?.value || "";
  if (!viewTag || viewTag === "__untagged__") {
    bar.classList.add("hidden");
    return;
  }
  bar.classList.remove("hidden");
  const isAlreadyCurrent = state.currentPlaylist.toLowerCase() === viewTag.toLowerCase();
  if (isAlreadyCurrent) {
    hint.textContent = `Viewing "${viewTag}" (active Current Playlist for Auto-DJ)`;
    btn.classList.add("hidden");
  } else {
    hint.textContent = `Organizing "${viewTag}" while Auto-DJ plays "${currentPlaylistLabel()}"`;
    btn.classList.remove("hidden");
  }
}

async function setCurrentPlaylist(playlistName, autoStartIfIdle = false) {
  const clean = (playlistName || "").trim();
  state.currentPlaylist = clean;
  if (state.settingsPayload?.settings && state.settingsPayload.settings.current_playlist !== clean) {
    try {
      await saveSettings({ ...state.settingsPayload.settings, current_playlist: clean });
    } catch {
      // Best-effort persistence
    }
  }
  await refreshCurrentPlaylist();
  updateLibraryPlaylistBar();
  renderTrackList();

  const player = el("audioPlayer");
  if (autoStartIfIdle && (!state.currentTrack || player.paused) && state.currentPlaylistTracks.length > 0) {
    playCurrentPlaylistIndex(0, true);
  }
}

async function refreshCurrentPlaylist() {
  const sort = el("sortSelect")?.value || "newest";
  const params = new URLSearchParams({ sort });
  if (state.currentPlaylist) {
    params.set("tag", state.currentPlaylist);
  }
  const data = await apiJson(`/api/tracks?${params.toString()}`);
  state.currentPlaylistTracks = data.tracks || [];
  if (state.currentTrack) {
    state.currentTrackIndex = state.currentPlaylistTracks.findIndex((t) => t.id === state.currentTrack.id);
  } else {
    state.currentTrackIndex = -1;
  }
  updateDeckQueueBadge();
  updateDeckMeta();
}

function updateDeckQueueBadge() {
  const badge = el("deckQueueBadge");
  if (!badge) return;
  const total = state.currentPlaylistTracks.length;
  if (total === 0) {
    badge.textContent = "0 waiting";
    return;
  }
  if (state.currentTrackIndex >= 0) {
    badge.textContent = `${state.currentTrackIndex + 1}/${total} in queue`;
  } else {
    badge.textContent = `${total} track${total === 1 ? "" : "s"}`;
  }
}

async function saveTrackTags(track, nextTags) {
  const res = await apiJson(
    `/api/tracks/${encodeURIComponent(track.date)}/${encodeURIComponent(track.folder)}/tags`,
    {
      method: "POST",
      body: JSON.stringify({ tags: nextTags }),
    }
  );
  if (state.currentTrack?.id === res.track.id) {
    state.currentTrack = res.track;
  }
  if (state.inspectedTrack?.id === res.track.id) {
    state.inspectedTrack = res.track;
    renderModalTrackTags(res.track);
  }
  syncTagDropdowns(res.all_tags);
  await Promise.all([refreshTracks(), refreshCurrentPlaylist()]);
}

async function refreshTracks() {
  const sort = el("sortSelect").value || "newest";
  const date = el("dateFilterSelect").value || "";
  const tag = el("tagFilterSelect")?.value || "";
  const q = el("searchTracksInput").value.trim();

  const params = new URLSearchParams({ sort });
  if (date) params.set("date", date);
  if (tag) params.set("tag", tag);
  if (q) params.set("q", q);

  const data = await apiJson(`/api/tracks?${params.toString()}`);
  state.tracks = data.tracks || [];
  state.dates = data.dates || [];
  syncTagDropdowns(data.tags || []);

  // Refresh date filter dropdown while preserving selection
  const dateSel = el("dateFilterSelect");
  const prevDate = dateSel.value;
  clearNode(dateSel);
  dateSel.appendChild(makeEl("option", "", "All Dates"));
  dateSel.firstChild.value = "";
  for (const d of state.dates) {
    const opt = document.createElement("option");
    opt.value = d;
    opt.textContent = d;
    dateSel.appendChild(opt);
  }
  dateSel.value = prevDate;

  const filterNote = tag === "__untagged__" ? " · Untagged" : tag ? ` · Playlist: ${tag}` : "";
  el("libraryCountHint").textContent = `Dated outputs · ${data.total} track${data.total === 1 ? "" : "s"}${filterNote}`;

  renderTrackList();
}

function renderTrackList() {
  const list = el("trackList");
  clearNode(list);

  if (state.tracks.length === 0) {
    const tag = el("tagFilterSelect")?.value || "";
    const emptyMsg = tag
      ? `No tracks in "${tag === "__untagged__" ? "Untagged" : tag}". Tag songs using "+ Tag" to organize playlists while Auto-DJ plays "${currentPlaylistLabel()}".`
      : "No generated tracks yet. Enter a prompt, style, or lyrics — or click Generate Song to create your first dated track.";
    list.appendChild(makeEl("div", "empty-state", emptyMsg));
    return;
  }

  state.tracks.forEach((track) => {
    const card = makeEl("article", "track-card");
    card.setAttribute("role", "listitem");
    if (state.currentTrack && state.currentTrack.id === track.id) {
      card.classList.add("playing");
    }

    const top = makeEl("div", "track-top");
    const titleWrap = makeEl("div", "track-title-wrap");
    titleWrap.appendChild(makeEl("div", "track-title", track.title));
    const timePart = (track.created_at || "").slice(11, 19);
    titleWrap.appendChild(
      makeEl("div", "track-sub", `${track.date} ${timePart} UTC · ${formatSeconds(track.duration_s)}`)
    );
    top.appendChild(titleWrap);

    const playBtn = makeEl(
      "button",
      "btn btn-sm btn-secondary",
      state.currentTrack?.id === track.id && !el("audioPlayer").paused ? "Pause" : "Play"
    );
    playBtn.type = "button";
    playBtn.addEventListener("click", () => {
      const player = el("audioPlayer");
      if (state.currentTrack?.id === track.id) {
        if (player.paused) player.play();
        else player.pause();
      } else {
        playTrackObject(track, true);
      }
    });
    top.appendChild(playBtn);
    card.appendChild(top);

    if (track.style) {
      card.appendChild(makeEl("div", "track-style-preview", track.style));
    }

    const chips = makeEl("div", "track-chips");
    chips.appendChild(
      makeEl("span", track.instrumental ? "chip chip-inst" : "chip chip-vocal", track.instrumental ? "Instrumental" : "Vocal")
    );
    chips.appendChild(
      makeEl("span", "chip", `${track.music_model.split("/").pop()} [${(track.music_instance || "lan").toUpperCase()}]`)
    );
    if (track.llm_model) {
      chips.appendChild(makeEl("span", "chip", `Named by ${track.llm_model.split("/").pop()}`));
    }
    card.appendChild(chips);

    // Per-Song Playlist Tags Row (inline add/remove without disturbing Current Playlist!)
    const tagsRow = makeEl("div", "track-tags-row");
    for (const tag of track.tags || []) {
      const isCurrent = state.currentPlaylist && tag.toLowerCase() === state.currentPlaylist.toLowerCase();
      const pill = makeEl("span", isCurrent ? "tag-pill active-playlist" : "tag-pill");
      pill.appendChild(makeEl("span", "", `#${tag}`));
      const rmBtn = makeEl("button", "tag-remove-btn", "×");
      rmBtn.type = "button";
      rmBtn.title = `Remove tag "${tag}"`;
      rmBtn.addEventListener("click", async () => {
        const next = (track.tags || []).filter((t) => t.toLowerCase() !== tag.toLowerCase());
        try {
          await saveTrackTags(track, next);
        } catch (err) {
          showRunError(err.message);
        }
      });
      pill.appendChild(rmBtn);
      tagsRow.appendChild(pill);
    }

    const addTagBtn = makeEl("button", "tag-add-trigger", "+ Tag");
    addTagBtn.type = "button";
    addTagBtn.title = "Attach this track to a playlist tag";
    addTagBtn.addEventListener("click", () => {
      state.openTagEditorTrackId = state.openTagEditorTrackId === track.id ? null : track.id;
      renderTrackList();
      if (state.openTagEditorTrackId === track.id) {
        const inp = card.parentElement?.querySelector(`input[data-tag-track="${CSS.escape(track.id)}"]`);
        if (inp) inp.focus();
      }
    });
    tagsRow.appendChild(addTagBtn);
    card.appendChild(tagsRow);

    if (state.openTagEditorTrackId === track.id) {
      const editor = makeEl("form", "inline-tag-editor");
      const inp = document.createElement("input");
      inp.type = "text";
      inp.setAttribute("list", "playlistTagsList");
      inp.setAttribute("data-tag-track", track.id);
      inp.placeholder = "Playlist name (Enter to attach)...";
      inp.autocomplete = "off";
      const submitBtn = makeEl("button", "btn btn-secondary btn-sm", "Add");
      submitBtn.type = "submit";
      editor.appendChild(inp);
      editor.appendChild(submitBtn);
      editor.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const newTag = inp.value.trim();
        if (!newTag) return;
        try {
          state.openTagEditorTrackId = null;
          await saveTrackTags(track, [...(track.tags || []), newTag]);
        } catch (err) {
          showRunError(err.message);
        }
      });
      card.appendChild(editor);
    }

    const actions = makeEl("div", "track-actions");
    const infoBtn = makeEl("button", "btn btn-ghost btn-sm", "Details");
    infoBtn.type = "button";
    infoBtn.addEventListener("click", () => openTrackModal(track));
    actions.appendChild(infoBtn);

    const dl = makeEl("a", "btn btn-ghost btn-sm", "WAV");
    dl.href = track.audio_url;
    dl.download = track.audio_filename;
    actions.appendChild(dl);

    const delBtn = makeEl("button", "btn btn-ghost btn-sm btn-danger", "Delete");
    delBtn.type = "button";
    delBtn.addEventListener("click", async () => {
      if (!confirm(`Delete "${track.title}" (${track.date}/${track.folder})?`)) return;
      try {
        await apiJson(`/api/tracks/${encodeURIComponent(track.date)}/${encodeURIComponent(track.folder)}`, {
          method: "DELETE",
        });
        if (state.currentTrack?.id === track.id) {
          el("audioPlayer").pause();
          state.currentTrack = null;
          state.currentTrackIndex = -1;
          updateDeckMeta();
        }
        await Promise.all([refreshTracks(), refreshCurrentPlaylist()]);
      } catch (err) {
        showRunError(err.message);
      }
    });
    actions.appendChild(delBtn);

    card.appendChild(actions);
    list.appendChild(card);
  });
}

function playTrackObject(track, autoplay) {
  if (!track) return;
  state.currentTrack = track;
  state.currentTrackIndex = state.currentPlaylistTracks.findIndex((t) => t.id === track.id);

  const player = el("audioPlayer");
  player.src = track.audio_url;
  player.load();
  updateDeckQueueBadge();
  updateDeckMeta();
  renderTrackList();
  if (autoplay) {
    player.play().catch(() => {});
  }
}

function playCurrentPlaylistIndex(idx, autoplay) {
  if (idx < 0 || idx >= state.currentPlaylistTracks.length) return;
  playTrackObject(state.currentPlaylistTracks[idx], autoplay);
}

function updateDeckMeta() {
  const t = state.currentTrack;
  const dl = el("downloadCurrentLink");
  if (!t) {
    el("deckTitle").textContent = "No track loaded";
    el("deckMeta").textContent = `Current Playlist: ${currentPlaylistLabel()} · click Play or generate a track`;
    dl.classList.add("hidden");
    el("playPauseBtn").textContent = "Play";
    return;
  }
  el("deckTitle").textContent = t.title;
  const queueTag = state.currentTrackIndex >= 0
    ? `Current Playlist: ${currentPlaylistLabel()}`
    : `Preview (Auto-DJ returns to ${currentPlaylistLabel()})`;
  el("deckMeta").textContent = `${t.date} · ${t.music_model.split("/").pop()} [${(t.music_instance || "lan").toUpperCase()}] · ${queueTag}`;
  dl.href = t.audio_url;
  dl.download = t.audio_filename;
  dl.classList.remove("hidden");
}

function renderModalTrackTags(track) {
  const container = el("modalTrackTags");
  if (!container) return;
  clearNode(container);
  const tags = track.tags || [];
  if (tags.length === 0) {
    container.appendChild(makeEl("span", "param-note", "No playlist tags yet — add one below."));
    return;
  }
  for (const tag of tags) {
    const isCurrent = state.currentPlaylist && tag.toLowerCase() === state.currentPlaylist.toLowerCase();
    const pill = makeEl("span", isCurrent ? "tag-pill active-playlist" : "tag-pill");
    pill.appendChild(makeEl("span", "", `#${tag}`));
    const rmBtn = makeEl("button", "tag-remove-btn", "×");
    rmBtn.type = "button";
    rmBtn.addEventListener("click", async () => {
      const next = tags.filter((t) => t.toLowerCase() !== tag.toLowerCase());
      try {
        await saveTrackTags(track, next);
      } catch (err) {
        showRunError(err.message);
      }
    });
    pill.appendChild(rmBtn);
    container.appendChild(pill);
  }
}

function openTrackModal(track) {
  if (!track) return;
  state.inspectedTrack = track;
  el("modalTrackTitle").textContent = track.title;
  el("modalTrackSub").textContent = `${track.date}/${track.folder}/${track.audio_filename} · ${track.music_model} (${track.schema_id}) · ${formatSeconds(track.duration_s)} · ${track.sample_rate} Hz`;
  renderModalTrackTags(track);
  if (el("modalAddTagInput")) el("modalAddTagInput").value = "";
  el("modalTrackPrompt").textContent = track.general_prompt || "(none)";
  el("modalTrackStyle").textContent = track.style || "(none)";
  el("modalTrackLyrics").textContent = track.lyrics || "(instrumental / none)";
  const dl = el("modalDownloadLink");
  dl.href = track.audio_url;
  dl.download = track.audio_filename;
  el("trackModal").showModal();
}

// --- Bootstrap & Events ---

async function refreshModels() {
  el("refreshModelsBtn").disabled = true;
  try {
    state.discovery = await apiJson("/api/models");
    renderInstanceStatus();
    populateModelDropdowns();
  } catch (err) {
    showRunError(err.message);
  } finally {
    el("refreshModelsBtn").disabled = false;
  }
}

async function initApp() {
  try {
    const [settingsPayload, schemasPayload] = await Promise.all([
      apiJson("/api/settings"),
      apiJson("/api/schemas"),
    ]);
    state.settingsPayload = settingsPayload;
    state.schemas = schemasPayload.schemas || [];
    state.schemaById.clear();
    for (const s of state.schemas) {
      state.schemaById.set(s.id, s);
    }

    state.currentPlaylist = settingsPayload.settings.current_playlist || "";
    renderConnectionModeButtons(settingsPayload.settings.connection_mode);
    setDurationSeconds(settingsPayload.settings.default_duration_s || 30);

    await Promise.all([refreshModels(), refreshTracks(), refreshCurrentPlaylist(), checkActiveJobs()]);
  } catch (err) {
    showRunError(err.message);
  }
}

function syncDurationPresetButtons(val) {
  const num = Math.round(Number(val) || 0);
  document.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.classList.toggle("active", Number(btn.dataset.duration) === num);
  });
}

function setDurationSeconds(sec) {
  const clean = Math.max(1, Math.min(600, Math.round(Number(sec) || 30)));
  el("durationInput").value = String(clean);
  const rangeMax = Number(el("durationRange").max) || 360;
  el("durationRange").value = String(Math.min(clean, rangeMax));
  syncDurationPresetButtons(clean);
}

function wireEvents() {
  // Connection mode quick toggle
  document.querySelectorAll(".mode-btn").forEach((btn) => {
    btn.addEventListener("click", () => quickSwitchMode(btn.dataset.mode));
  });

  el("refreshModelsBtn").addEventListener("click", refreshModels);
  el("openSettingsBtn").addEventListener("click", openSettingsModal);
  el("closeSettingsBtn").addEventListener("click", () => el("settingsModal").close());
  el("cancelSettingsBtn").addEventListener("click", () => el("settingsModal").close());

  el("sshCandidateSelect").addEventListener("change", (ev) => {
    if (ev.target.value) {
      el("settingsLanUrl").value = ev.target.value;
    }
  });

  el("resetLocalDefaultBtn").addEventListener("click", () => {
    el("settingsLocalUrl").value = state.settingsPayload?.local_default_url || "http://127.0.0.1:8888";
  });

  el("settingsForm").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const errBanner = el("settingsErrorBanner");
    errBanner.className = "banner banner-error hidden";
    const cur = state.settingsPayload?.settings || {};
    const next = {
      ...cur,
      connection_mode: el("settingsConnectionMode").value,
      lan_url: el("settingsLanUrl").value.trim(),
      lan_secret_var: el("settingsLanSecretVar").value.trim(),
      local_url: el("settingsLocalUrl").value.trim(),
      local_secret_var: el("settingsLocalSecretVar").value.trim(),
      music_target: el("settingsMusicTarget").value,
      llm_target: el("settingsLlmTarget").value,
      output_dir: el("settingsOutputDir").value.trim() || "outputs",
      default_duration_s: Number(el("settingsDefaultDuration").value) || 30,
    };
    try {
      await saveSettings(next);
      el("settingsModal").close();
      await Promise.all([refreshModels(), refreshTracks(), checkActiveJobs()]);
    } catch (err) {
      errBanner.className = "banner banner-error";
      errBanner.textContent = err.message;
    }
  });

  el("musicModelSelect").addEventListener("change", () => {
    updateSchemaInspector();
    renderActiveRouteBadges();
    persistSelectedModels();
  });
  el("llmModelSelect").addEventListener("change", () => {
    const picked = decodeModelValue(el("llmModelSelect").value);
    state.userPinnedLlmId = picked.id || "";
    renderActiveRouteBadges();
    persistSelectedModels();
  });

  el("durationRange").addEventListener("input", (ev) => {
    el("durationInput").value = ev.target.value;
    syncDurationPresetButtons(ev.target.value);
  });
  el("durationInput").addEventListener("input", (ev) => {
    const rangeMax = Number(el("durationRange").max) || 360;
    el("durationRange").value = String(Math.min(Number(ev.target.value) || 30, rangeMax));
    syncDurationPresetButtons(ev.target.value);
  });
  document.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.addEventListener("click", () => setDurationSeconds(btn.dataset.duration));
  });

  el("loadSchemaExampleBtn").addEventListener("click", () => {
    const picked = decodeModelValue(el("musicModelSelect").value);
    const schema = resolveSchemaForModelId(picked.id);
    if (!schema) return;
    el("styleInput").value = schema.style_example || "";
    el("lyricsInput").value = schema.lyrics_example || "";
    el("instrumentalToggle").checked = schema.lyrics_policy === "unused";
    clearActiveDraft();
    updateGenerateButtonLabel();
  });

  el("draftBtn").addEventListener("click", handleDraftWithLlm);
  el("generateBtn").addEventListener("click", handleGenerateSong);
  el("cancelJobBtn").addEventListener("click", handleCancelActiveJob);
  el("generalPromptInput").addEventListener("input", () => {
    if (
      state.activeDraft &&
      el("generalPromptInput").value.trim() !== state.activeDraft.generalPromptSnapshot
    ) {
      clearActiveDraft();
    }
  });
  el("styleInput").addEventListener("input", updateGenerateButtonLabel);
  el("lyricsInput").addEventListener("input", updateGenerateButtonLabel);
  el("instrumentalToggle").addEventListener("change", updateGenerateButtonLabel);
  el("clearInputsBtn").addEventListener("click", () => {
    el("generalPromptInput").value = "";
    el("styleInput").value = "";
    el("lyricsInput").value = "";
    el("seedInput").value = "";
    clearActiveDraft();
    el("draftPreviewBanner").className = "banner banner-info hidden";
  });

  // + Section popover menu
  el("sectionMenuBtn").addEventListener("click", (ev) => {
    ev.stopPropagation();
    const menu = el("sectionMenu");
    const willOpen = menu.classList.contains("hidden");
    menu.classList.toggle("hidden", !willOpen);
    el("sectionMenuBtn").setAttribute("aria-expanded", String(willOpen));
  });
  document.addEventListener("click", (ev) => {
    const wrap = el("sectionMenuBtn")?.parentElement;
    if (wrap && !wrap.contains(ev.target)) {
      closeSectionMenu();
    }
  });
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") closeSectionMenu();
  });

  // Library filters & sort (independent from Current Playlist Auto-DJ!)
  el("sortSelect").addEventListener("change", () => {
    refreshTracks();
    refreshCurrentPlaylist();
  });
  el("tagFilterSelect").addEventListener("change", () => {
    updateLibraryPlaylistBar();
    refreshTracks();
  });
  el("djThisPlaylistBtn").addEventListener("click", () => {
    const viewTag = el("tagFilterSelect")?.value || "";
    if (viewTag && viewTag !== "__untagged__") {
      setCurrentPlaylist(viewTag, true);
    }
  });
  el("dateFilterSelect").addEventListener("change", refreshTracks);
  el("refreshTracksBtn").addEventListener("click", () => {
    refreshTracks();
    refreshCurrentPlaylist();
  });
  let searchTimer = null;
  el("searchTracksInput").addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(refreshTracks, 220);
  });

  // Bottom Deck Current Playlist selector (specialty Auto-DJ target)
  el("currentPlaylistSelect").addEventListener("change", (ev) => {
    setCurrentPlaylist(ev.target.value, false);
  });

  // Audio deck controls (always operate on state.currentPlaylistTracks!)
  const player = el("audioPlayer");
  player.volume = Number(el("volumeBar").value);

  el("playPauseBtn").addEventListener("click", () => {
    if (!state.currentTrack) {
      if (state.currentPlaylistTracks.length > 0) {
        playCurrentPlaylistIndex(0, true);
      } else if (state.tracks.length > 0) {
        playTrackObject(state.tracks[0], true);
      }
      return;
    }
    if (player.paused) player.play();
    else player.pause();
  });

  el("prevTrackBtn").addEventListener("click", () => {
    const queue = state.currentPlaylistTracks;
    if (queue.length === 0) return;
    const nextIdx = state.currentTrackIndex > 0 ? state.currentTrackIndex - 1 : queue.length - 1;
    playCurrentPlaylistIndex(nextIdx, true);
  });

  el("nextTrackBtn").addEventListener("click", () => {
    const queue = state.currentPlaylistTracks;
    if (queue.length === 0) return;
    const nextIdx = state.currentTrackIndex >= 0 ? (state.currentTrackIndex + 1) % queue.length : 0;
    playCurrentPlaylistIndex(nextIdx, true);
  });

  player.addEventListener("play", () => {
    el("playPauseBtn").textContent = "Pause";
    renderTrackList();
  });
  player.addEventListener("pause", () => {
    el("playPauseBtn").textContent = "Play";
    renderTrackList();
  });
  player.addEventListener("timeupdate", () => {
    el("currentTimeLabel").textContent = formatSeconds(player.currentTime);
    if (Number.isFinite(player.duration) && player.duration > 0) {
      el("totalTimeLabel").textContent = formatSeconds(player.duration);
      el("seekBar").value = String(Math.round((player.currentTime / player.duration) * 1000));
    }
  });
  player.addEventListener("loadedmetadata", () => {
    if (Number.isFinite(player.duration)) {
      el("totalTimeLabel").textContent = formatSeconds(player.duration);
    }
  });
  player.addEventListener("ended", async () => {
    if (!el("autoplayQueueToggle").checked) return;
    // Refresh current_playlist queue so any songs newly generated or tagged into Current Playlist are picked up!
    try {
      await refreshCurrentPlaylist();
    } catch {
      // Use existing queue snapshot on transient error
    }
    const queue = state.currentPlaylistTracks;
    if (queue.length === 0) return;
    if (state.currentTrackIndex >= 0) {
      if (queue.length > 1) {
        const nextIdx = (state.currentTrackIndex + 1) % queue.length;
        playCurrentPlaylistIndex(nextIdx, true);
      }
    } else {
      // Returning from a preview track outside Current Playlist -> start Current Playlist automatically
      playCurrentPlaylistIndex(0, true);
    }
  });

  // Track modal add-tag button
  const addModalTag = async () => {
    if (!state.inspectedTrack) return;
    const inp = el("modalAddTagInput");
    const newTag = inp?.value.trim() || "";
    if (!newTag) return;
    inp.value = "";
    try {
      await saveTrackTags(state.inspectedTrack, [...(state.inspectedTrack.tags || []), newTag]);
    } catch (err) {
      showRunError(err.message);
    }
  };
  el("modalAddTagBtn").addEventListener("click", addModalTag);
  el("modalAddTagInput").addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") {
      ev.preventDefault();
      addModalTag();
    }
  });

  el("seekBar").addEventListener("input", (ev) => {
    if (Number.isFinite(player.duration) && player.duration > 0) {
      player.currentTime = (Number(ev.target.value) / 1000) * player.duration;
    }
  });

  el("volumeBar").addEventListener("input", (ev) => {
    player.volume = Number(ev.target.value);
  });

  el("inspectCurrentBtn").addEventListener("click", () => {
    if (state.currentTrack) openTrackModal(state.currentTrack);
  });
  el("closeTrackModalBtn").addEventListener("click", () => el("trackModal").close());
  el("reuseTrackInputsBtn").addEventListener("click", () => {
    const t = state.inspectedTrack;
    if (!t) return;
    el("generalPromptInput").value = t.general_prompt || "";
    el("styleInput").value = t.style || "";
    el("lyricsInput").value = t.lyrics || "";
    el("instrumentalToggle").checked = Boolean(t.instrumental);
    clearActiveDraft();
    updateGenerateButtonLabel();
    el("trackModal").close();
  });
}

wireEvents();
initApp();
