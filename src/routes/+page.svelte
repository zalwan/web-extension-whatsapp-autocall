<script>
  import { onMount } from "svelte";

  let enabled = $state(true);
  let delay = $state(5);
  let maxRetries = $state(0);
  let state = $state("-");
  let retry = $state(0);
  let type = $state("-");

  async function load() {
    const res = await chrome.storage.local.get(["enabled", "delayMs", "maxRetries"]);
    enabled = res.enabled !== false;
    delay = (res.delayMs || 5000) / 1000;
    maxRetries = res.maxRetries || 0;
    await refreshStatus();
  }

  async function save() {
    await chrome.storage.local.set({
      enabled,
      delayMs: (parseInt(delay, 10) || 5) * 1000,
      maxRetries: parseInt(maxRetries, 10) || 0
    });
  }

  async function refreshStatus() {
    try {
      const resp = await chrome.runtime.sendMessage({ type: "GET_STATUS" });
      if (resp && !resp.error) {
        state = resp.state || "-";
        retry = resp.retryCount ?? 0;
        type = resp.lastCallType || "-";
      }
    } catch (e) {}
  }

  async function stop() {
    await chrome.runtime.sendMessage({ type: "STOP" });
    await refreshStatus();
  }

  async function reset() {
    await chrome.runtime.sendMessage({ type: "RESET_COUNTER" });
    await refreshStatus();
  }

  async function redialNow() {
    await chrome.runtime.sendMessage({ type: "REDIAL_NOW" });
    await refreshStatus();
  }

  onMount(() => {
    load();
    const iv = setInterval(refreshStatus, 1000);
    return () => clearInterval(iv);
  });

  const stateLabel = $derived(
    state === "CALLING" ? "Calling" :
    state === "CONNECTED" ? "Connected" :
    state === "COOLDOWN" ? "Waiting to redial" :
    state === "IDLE" ? "Idle" : state
  );

  const stateColor = $derived(
    state === "CALLING" ? "#25D366" :
    state === "CONNECTED" ? "#34B7F1" :
    state === "COOLDOWN" ? "#F5A623" : "#999"
  );
</script>

<main>
  <header>
    <div class="logo">WA</div>
    <div class="title">
      <h1>Auto-Redial</h1>
      <p>WhatsApp Web</p>
    </div>
    <label class="switch" title="Aktif/nonaktif">
      <input type="checkbox" bind:checked={enabled} onchange={save} />
      <span class="slider"></span>
    </label>
  </header>

  <section class="card status-card">
    <div class="status-row">
      <span class="dot" style="background:{stateColor}"></span>
      <span class="status-text">{stateLabel}</span>
    </div>
    <div class="metrics">
      <div class="metric">
        <span class="metric-label">Retry</span>
        <span class="metric-value">{retry}</span>
      </div>
      <div class="metric">
        <span class="metric-label">Tipe</span>
        <span class="metric-value">{type === "video" ? "Video" : "Voice"}</span>
      </div>
      <div class="metric">
        <span class="metric-label">Max</span>
        <span class="metric-value">{maxRetries === 0 ? "∞" : maxRetries}</span>
      </div>
    </div>
  </section>

  <section class="card">
    <label class="field">
      <span>Redial delay (seconds)</span>
      <input type="number" min="1" max="60" bind:value={delay} onchange={save} />
    </label>
    <label class="field">
      <span>Max retry (0 = unlimited)</span>
      <input type="number" min="0" max="100" bind:value={maxRetries} onchange={save} />
    </label>
  </section>

  <section class="actions">
    <button class="btn primary" onclick={redialNow}>Redial now</button>
    <div class="btn-row">
      <button class="btn" onclick={stop}>Stop</button>
      <button class="btn" onclick={reset}>Reset counter</button>
    </div>
  </section>

  <footer>
    Auto-redial when a call is not answered.
  </footer>
</main>

<style>
  :global(*) { box-sizing: border-box; }
  :global(body) {
    font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
    margin: 0;
    padding: 0;
    width: 300px;
    color: #1f2937;
    background: linear-gradient(180deg, #f0fdf4 0%, #ffffff 100%);
  }

  main { padding: 14px; }

  header {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 12px;
  }
  .logo {
    width: 36px; height: 36px;
    border-radius: 10px;
    background: linear-gradient(135deg, #25D366, #128C7E);
    color: #fff;
    display: flex; align-items: center; justify-content: center;
    font-weight: 700; font-size: 13px;
    box-shadow: 0 4px 10px rgba(37,211,102,.35);
  }
  .title { flex: 1; }
  .title h1 { font-size: 15px; margin: 0; color: #111827; }
  .title p { font-size: 11px; margin: 0; color: #6b7280; }

  .switch { position: relative; display: inline-block; width: 40px; height: 22px; }
  .switch input { opacity: 0; width: 0; height: 0; }
  .slider {
    position: absolute; inset: 0;
    background: #d1d5db; border-radius: 22px;
    transition: .25s;
    cursor: pointer;
  }
  .slider:before {
    content: ""; position: absolute;
    width: 16px; height: 16px; left: 3px; top: 3px;
    background: #fff; border-radius: 50%;
    transition: .25s;
    box-shadow: 0 1px 3px rgba(0,0,0,.2);
  }
  .switch input:checked + .slider { background: #25D366; }
  .switch input:checked + .slider:before { transform: translateX(18px); }

  .card {
    background: #fff;
    border: 1px solid #e5e7eb;
    border-radius: 12px;
    padding: 12px;
    margin-bottom: 10px;
    box-shadow: 0 1px 2px rgba(0,0,0,.04);
  }

  .status-card { padding: 12px; }
  .status-row {
    display: flex; align-items: center; gap: 8px;
    font-size: 14px; font-weight: 600;
    margin-bottom: 10px;
  }
  .dot {
    width: 10px; height: 10px; border-radius: 50%;
    box-shadow: 0 0 0 3px rgba(37,211,102,.15);
  }
  .metrics {
    display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px;
  }
  .metric {
    background: #f9fafb; border-radius: 8px;
    padding: 8px 6px; text-align: center;
  }
  .metric-label { display: block; font-size: 10px; color: #6b7280; text-transform: uppercase; letter-spacing: .04em; }
  .metric-value { display: block; font-size: 15px; font-weight: 700; color: #111827; margin-top: 2px; }

  .field {
    display: flex; justify-content: space-between; align-items: center;
    margin: 8px 0; font-size: 13px;
  }
  .field input {
    width: 80px; padding: 6px 8px;
    border: 1px solid #d1d5db; border-radius: 8px;
    font-size: 13px; text-align: center;
    transition: border-color .15s;
  }
  .field input:focus { outline: none; border-color: #25D366; }

  .actions { margin-bottom: 10px; }
  .btn {
    width: 100%; padding: 9px;
    border: 1px solid #e5e7eb; border-radius: 10px;
    background: #fff; color: #374151;
    font-size: 13px; font-weight: 600;
    cursor: pointer; transition: all .15s;
    margin-bottom: 6px;
  }
  .btn:hover { background: #f3f4f6; transform: translateY(-1px); }
  .btn.primary {
    background: linear-gradient(135deg, #25D366, #128C7E);
    color: #fff; border: none;
    box-shadow: 0 4px 12px rgba(37,211,102,.35);
  }
  .btn.primary:hover { filter: brightness(1.05); }
  .btn-row { display: flex; gap: 6px; }
  .btn-row .btn { flex: 1; margin-bottom: 0; }

  footer {
    text-align: center; font-size: 10px; color: #9ca3af;
    margin-top: 4px;
  }
</style>
