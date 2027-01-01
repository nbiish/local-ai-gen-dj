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
  currentTrack: null,
  currentTrackIndex: -1,
  inspectedTrack: null,
  isGenerating: false,
  runTimerHandle: null,
  activeJobId: null,
  activeJobStartedMs: 0,
  activeJobStageLabel: "",
  jobPollHandle: null,
  lastAppliedDraftJobId: null,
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
      const verb = probe.hint && probe.hint.toLowerCase().includes("rendering") ? "rendering" : "online";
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
  }

  const targetLlmVal =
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

  // Sync instrumental toggle lock for instrumental-only models
  const instToggle = el("instrumentalToggle");
  const lyricsBox = el("lyricsInput");
  if (schema.lyrics_policy === "unused") {
    instToggle.checked = true;
    instToggle.disabled = true;
    lyricsBox.disabled = true;
    el("instrumentalHint").textContent = `${schema.display_name} is instrumental/SFX-only (lyrics unused).`;
    el("lyricsFormatHint").textContent = "Unused by this model";
  } else {
    instToggle.disabled = false;
    lyricsBox.disabled = false;
    el("instrumentalHint").textContent =
      schema.instrumental_policy === "never"
        ? `Instrumental mode uses structure tags (${schema.instrumental_lyrics.replace(/\n/g, " ")})`
        : "Auto-enabled if Style is filled with empty Lyrics";
    el("lyricsFormatHint").textContent =
      schema.section_case === "lower"
        ? "Lowercase tags: [verse], [chorus], [bridge]"
        : "Title-Case tags: [Verse], [Chorus], [Bridge]";
  }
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
  el("generateBtn").disabled = busy;
  el("draftBtn").disabled = busy;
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
      showRunStatus(`${state.activeJobStageLabel} (${elapsed}s)...`);
    };
    renderTick();
    state.runTimerHandle = setInterval(renderTick, 1000);
  } else {
    state.activeJobStageLabel = "";
  }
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

  // Show LLM-drafted title/style/lyrics live as soon as Stage 1 completes (while audio renders)
  if (job.drafted_title && state.lastAppliedDraftJobId !== job.id) {
    state.lastAppliedDraftJobId = job.id;
    if (job.drafted_style) el("styleInput").value = job.drafted_style;
    if (job.drafted_lyrics) el("lyricsInput").value = job.drafted_lyrics;
    el("instrumentalToggle").checked = Boolean(job.instrumental);
    const banner = el("draftPreviewBanner");
    banner.className = "banner banner-info";
    banner.textContent = `Rendering "${job.drafted_title}" on ${(job.music_instance || "lan").toUpperCase()} (${job.music_model}) — DJ playback stays live while audio renders.`;
  }

  if (!isTerminalJobStatus(job.status)) {
    return;
  }

  stopJobPolling();
  setBusy(false);

  if (job.status === "completed" && job.track) {
    const t = job.track;
    if (t.style) el("styleInput").value = t.style;
    if (t.lyrics) el("lyricsInput").value = t.lyrics;
    const warnNote = job.warnings?.length ? ` · Warnings: ${job.warnings.join("; ")}` : "";
    const banner = el("draftPreviewBanner");
    banner.className = "banner banner-info";
    banner.textContent = `Saved "${t.title}" → ${t.date}/${t.folder}/${t.audio_filename}${warnNote}`;
    showRunStatus(`Generated "${t.title}" (${formatSeconds(t.duration_s)})`);

    await refreshTracks();
    if (autoplayOnComplete) {
      const idx = state.tracks.findIndex((item) => item.id === t.id);
      if (idx >= 0) {
        playTrackAtIndex(idx, true);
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
  try {
    const res = await apiJson("/api/jobs");
    const active = (res.jobs || []).find((j) => !isTerminalJobStatus(j.status));
    if (active) {
      startPollingJob(active, false);
    }
  } catch {
    // Non-fatal on boot
  }
}

async function handleCancelActiveJob() {
  if (!state.activeJobId) return;
  const cancelBtn = el("cancelJobBtn");
  if (cancelBtn) cancelBtn.disabled = true;
  state.activeJobStageLabel = "Cancelling render on Unsloth";
  try {
    const res = await apiJson(`/api/jobs/${encodeURIComponent(state.activeJobId)}/cancel`, {
      method: "POST",
      body: "{}",
    });
    await applyJobSnapshot(res.job, false);
  } catch (err) {
    if (cancelBtn) cancelBtn.disabled = false;
    showRunError(err.message);
  }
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
  const payload = {
    general_prompt: el("generalPromptInput").value,
    style: el("styleInput").value,
    lyrics: el("lyricsInput").value,
    instrumental: el("instrumentalToggle").checked,
    music_model: musicPick.id,
    llm_model: llmPick.id,
    llm_instance: llmPick.instance,
    duration_s: Number(el("durationInput").value) || 30,
  };

  setBusy(true, "Drafting Style & Lyrics with LLM");
  el("draftPreviewBanner").className = "banner banner-info hidden";
  try {
    const drafted = await apiJson("/api/draft", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    el("styleInput").value = drafted.style || "";
    el("lyricsInput").value = drafted.lyrics || "";
    el("instrumentalToggle").checked = Boolean(drafted.instrumental);
    const banner = el("draftPreviewBanner");
    banner.className = "banner banner-info";
    banner.textContent = `LLM Draft Ready — Proposed Title: "${drafted.title}" (${drafted.notes} via ${drafted.llm_model} [${drafted.llm_instance.toUpperCase()}])`;
    showRunStatus("Draft applied to Style & Lyrics.");
  } catch (err) {
    showRunError(err.message);
  } finally {
    setBusy(false);
  }
}

async function handleGenerateSong() {
  const musicPick = decodeModelValue(el("musicModelSelect").value);
  const llmPick = decodeModelValue(el("llmModelSelect").value);
  const seedRaw = el("seedInput").value.trim();
  const payload = {
    general_prompt: el("generalPromptInput").value,
    style: el("styleInput").value,
    lyrics: el("lyricsInput").value,
    instrumental: el("instrumentalToggle").checked,
    music_model: musicPick.id,
    music_instance: musicPick.instance,
    llm_model: llmPick.id,
    llm_instance: llmPick.instance,
    duration_s: Number(el("durationInput").value) || 30,
    seed: seedRaw !== "" && Number.isInteger(Number(seedRaw)) ? Number(seedRaw) : null,
    mode: "",
  };

  setBusy(true, "Queued song generation", true);
  el("draftPreviewBanner").className = "banner banner-info hidden";
  try {
    const res = await apiJson("/api/jobs/generate", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    startPollingJob(res.job, true);
  } catch (err) {
    setBusy(false);
    showRunError(err.message);
  }
}

// --- Library & Playback Deck ---

async function refreshTracks() {
  const sort = el("sortSelect").value || "newest";
  const date = el("dateFilterSelect").value || "";
  const q = el("searchTracksInput").value.trim();

  const params = new URLSearchParams({ sort });
  if (date) params.set("date", date);
  if (q) params.set("q", q);

  const data = await apiJson(`/api/tracks?${params.toString()}`);
  state.tracks = data.tracks || [];
  state.dates = data.dates || [];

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

  el("libraryCountHint").textContent = `Dated outputs · ${data.total} track${data.total === 1 ? "" : "s"}`;

  // Sync active track index after resort/filter
  if (state.currentTrack) {
    state.currentTrackIndex = state.tracks.findIndex((t) => t.id === state.currentTrack.id);
  }
  renderTrackList();
}

function renderTrackList() {
  const list = el("trackList");
  clearNode(list);

  if (state.tracks.length === 0) {
    list.appendChild(
      makeEl(
        "div",
        "empty-state",
        "No generated tracks yet. Enter a prompt, style, or lyrics — or click Generate Song to create your first dated track."
      )
    );
    return;
  }

  state.tracks.forEach((track, idx) => {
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
        playTrackAtIndex(idx, true);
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
        await refreshTracks();
      } catch (err) {
        showRunError(err.message);
      }
    });
    actions.appendChild(delBtn);

    card.appendChild(actions);
    list.appendChild(card);
  });
}

function playTrackAtIndex(idx, autoplay) {
  if (idx < 0 || idx >= state.tracks.length) return;
  const track = state.tracks[idx];
  state.currentTrack = track;
  state.currentTrackIndex = idx;

  const player = el("audioPlayer");
  player.src = track.audio_url;
  player.load();
  updateDeckMeta();
  renderTrackList();
  if (autoplay) {
    player.play().catch(() => {});
  }
}

function updateDeckMeta() {
  const t = state.currentTrack;
  const dl = el("downloadCurrentLink");
  if (!t) {
    el("deckTitle").textContent = "No track loaded";
    el("deckMeta").textContent = "Generate or select a track from the dated library";
    dl.classList.add("hidden");
    el("playPauseBtn").textContent = "Play";
    return;
  }
  el("deckTitle").textContent = t.title;
  el("deckMeta").textContent = `${t.date} · ${t.music_model.split("/").pop()} [${(t.music_instance || "lan").toUpperCase()}] · ${t.instrumental ? "Instrumental" : "Vocal"}`;
  dl.href = t.audio_url;
  dl.download = t.audio_filename;
  dl.classList.remove("hidden");
}

function openTrackModal(track) {
  if (!track) return;
  state.inspectedTrack = track;
  el("modalTrackTitle").textContent = track.title;
  el("modalTrackSub").textContent = `${track.date}/${track.folder}/${track.audio_filename} · ${track.music_model} (${track.schema_id}) · ${formatSeconds(track.duration_s)} · ${track.sample_rate} Hz`;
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

    renderConnectionModeButtons(settingsPayload.settings.connection_mode);
    setDurationSeconds(settingsPayload.settings.default_duration_s || 30);

    await Promise.all([refreshModels(), refreshTracks(), checkActiveJobs()]);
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
  });

  el("draftBtn").addEventListener("click", handleDraftWithLlm);
  el("generateBtn").addEventListener("click", handleGenerateSong);
  el("cancelJobBtn").addEventListener("click", handleCancelActiveJob);
  el("clearInputsBtn").addEventListener("click", () => {
    el("generalPromptInput").value = "";
    el("styleInput").value = "";
    el("lyricsInput").value = "";
    el("seedInput").value = "";
    el("draftPreviewBanner").className = "banner banner-info hidden";
  });

  // Library filters & sort
  el("sortSelect").addEventListener("change", refreshTracks);
  el("dateFilterSelect").addEventListener("change", refreshTracks);
  el("refreshTracksBtn").addEventListener("click", refreshTracks);
  let searchTimer = null;
  el("searchTracksInput").addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(refreshTracks, 220);
  });

  // Audio deck controls
  const player = el("audioPlayer");
  player.volume = Number(el("volumeBar").value);

  el("playPauseBtn").addEventListener("click", () => {
    if (!state.currentTrack) {
      if (state.tracks.length > 0) playTrackAtIndex(0, true);
      return;
    }
    if (player.paused) player.play();
    else player.pause();
  });

  el("prevTrackBtn").addEventListener("click", () => {
    if (state.tracks.length === 0) return;
    const nextIdx = state.currentTrackIndex > 0 ? state.currentTrackIndex - 1 : state.tracks.length - 1;
    playTrackAtIndex(nextIdx, true);
  });

  el("nextTrackBtn").addEventListener("click", () => {
    if (state.tracks.length === 0) return;
    const nextIdx = (state.currentTrackIndex + 1) % state.tracks.length;
    playTrackAtIndex(nextIdx, true);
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
  player.addEventListener("ended", () => {
    if (el("autoplayQueueToggle").checked && state.tracks.length > 1) {
      const nextIdx = (state.currentTrackIndex + 1) % state.tracks.length;
      playTrackAtIndex(nextIdx, true);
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
    el("trackModal").close();
  });
}

wireEvents();
initApp();
