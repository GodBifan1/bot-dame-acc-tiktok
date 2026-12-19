/* bot-dame-acc-tiktok · fake panel engine */
(() => {
  const $ = (id) => document.getElementById(id);
  const runBtn = $('runBtn'), stopBtn = $('stopBtn');
  const statusText = $('statusText'), audioText = $('audioText');
  const logs = $('logs'), footText = $('footText'), threadTag = $('threadTag');
  const elAcc = $('statAcc'), elView = $('statView'), elProxy = $('statProxy'), elUptime = $('statUptime');

  const state = { running: false, acc: 1428, view: 0, uptime: 0, timers: [] };

  const audio = {
    ctx: null, src: null, gain: null, fallback: null, buffer: null, loading: null,
    async load() {
      if (this.buffer) return this.buffer;
      if (this.loading) return this.loading;
      this.loading = fetch('bot.mp3')
        .then((r) => { if (!r.ok) throw new Error('no file'); return r.arrayBuffer(); })
        .then((buf) => new Promise((res, rej) => {
          const Ctx = window.AudioContext || window.webkitAudioContext;
          this.ctx = this.ctx || new Ctx();
          this.ctx.decodeAudioData(buf, res, rej);
        }))
        .then((decoded) => { this.buffer = decoded; return decoded; })
        .catch(() => null);
      return this.loading;
    },
    async start() {
      const buf = await this.load();
      if (!buf) return this.startFallback();
      if (!this.ctx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new Ctx();
      }
      if (this.ctx.state === 'suspended') await this.ctx.resume();
      this.gain = this.ctx.createGain();
      this.gain.gain.value = 1;
      this.gain.connect(this.ctx.destination);
      this.src = this.ctx.createBufferSource();
      this.src.buffer = buf;
      this.src.loop = true;
      this.src.connect(this.gain);
      this.src.start(0);
    },
    startFallback() {
      if (!this.fallback) { this.fallback = new Audio('bot.mp3'); this.fallback.loop = true; }
      this.fallback.volume = 1;
      this.fallback.play().catch(() => {});
    },
    stop() {
      if (this.src) {
        try { this.src.stop(); } catch (e) {}
        try { this.src.disconnect(); } catch (e) {}
        this.src = null;
      }
      if (this.fallback) { try { this.fallback.pause(); this.fallback.currentTime = 0; } catch (e) {} }
      if (this.ctx && this.ctx.state === 'running') this.ctx.suspend();
    }
  };

  const ACC_POOL = ['linh.2k3', 'trang_97', 'hoa.nguyen', 'mai_2k4', 'quynh.anh', 'vy.2001', 'thao.official', 'ngoc.2005', 'ha.le', 'phuong.9x', 'diep.2k2', 'anhthu_'];
  const REGION = ['sg-1', 'sg-2', 'hk-1', 'vn-1', 'jp-1'];
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const pad = (n) => String(n).padStart(2, '0');
  function stamp() { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; }
  function line(cls, msg) {
    if (!logs) return;
    const p = document.createElement('p');
    p.innerHTML = `<span class="t">${stamp()}</span><span class="${cls}">${msg}</span>`;
    logs.appendChild(p);
    if (logs.children.length > 220) logs.removeChild(logs.firstChild);
    logs.scrollTop = logs.scrollHeight;
  }
  const sessionAcc = () => { const n = state.acc; return `${pad(Math.floor(n / 1000))}${n % 1000}`.slice(-4); };
  function bootLines() {
    line('info', '[boot] khởi tạo engine v2.4.1 ...');
    line('info', '[boot] nạp 128 proxy sống — ok');
    line('ok', '[boot] kết nối gateway ' + pick(REGION));
    line('ok', '[boot] worker sẵn sàng: 32/32');
    line('warnl', '[warn] phát hiện rate-limit, tự chuyển proxy pool');
    line('ok', '[run] bắt đầu farm · target tiktok.com/@……');
  }
  function tickLog() {
    const r = Math.random();
    if (r < .42) line('ok', `[login] acc #${sessionAcc()} · ${pick(ACC_POOL)} · xác minh ok`);
    else if (r < .72) line('info', `[view] +${Math.floor(Math.random() * 40) + 8} view · ip 103.${Math.floor(Math.random() * 240)}.${Math.floor(Math.random() * 240)}.${Math.floor(Math.random() * 240)}`);
    else if (r < .84) line('warnl', `[retry] timeout 3000ms · đổi sang ${pick(REGION)}`);
    else if (r < .93) line('ok', `[farm] acc mới farm xong · tổng ${state.acc}`);
    else if (r < .98) line('err', `[err] captcha nhẹ · solver giải xong sau ${Math.floor(Math.random() * 900) + 200}ms`);
    else line('info', `[loop] làm mới proxy pool · ${120 + Math.floor(Math.random() * 20)} sống`);
    if (footText) footText.textContent = `đang chạy · worker ${Math.floor(Math.random() * 8) + 25}/32 · ${pick(REGION)}`;
    if (threadTag) threadTag.textContent = `thread: ${Math.floor(Math.random() * 60) + 30}/64`;
  }
  function startLoops() {
    state.timers.push(setInterval(tickLog, 380 + Math.random() * 240));
    state.timers.push(setInterval(() => {
      if (!state.running) return;
      state.acc += Math.floor(Math.random() * 4) + 1;
      state.view = Math.floor(Math.random() * 900) + 1200;
      if (elAcc) elAcc.textContent = state.acc.toLocaleString('vi-VN');
      if (elView) elView.textContent = state.view.toLocaleString('vi-VN');
      if (Math.random() < .3 && elProxy) elProxy.textContent = 118 + Math.floor(Math.random() * 22);
    }, 900));
    state.timers.push(setInterval(() => {
      if (!state.running) return;
      state.uptime++;
      const h = Math.floor(state.uptime / 3600), m = Math.floor((state.uptime % 3600) / 60), s = state.uptime % 60;
      if (elUptime) elUptime.textContent = `${pad(h)}:${pad(m)}:${pad(s)}`;
    }, 1000));
  }
  async function start() {
    if (state.running) return;
    state.running = true;
    runBtn.disabled = true;
    stopBtn.disabled = false;
    if (statusText) { statusText.textContent = 'đang chạy'; statusText.className = 'v run'; }
    document.querySelector('.panel')?.classList.add('running');
    if (audioText) { audioText.textContent = 'đang phát (loop)'; audioText.classList.add('run'); }
    bootLines();
    await audio.start();
    startLoops();
  }
  function stop() {
    if (!state.running) return;
    state.running = false;
    runBtn.disabled = false;
    stopBtn.disabled = true;
    if (statusText) { statusText.textContent = 'đã dừng'; statusText.className = 'v'; }
    document.querySelector('.panel')?.classList.remove('running');
    if (audioText) { audioText.textContent = 'tắt'; audioText.classList.remove('run'); }
    audio.stop();
    state.timers.forEach(clearInterval);
    state.timers = [];
    if (footText) footText.textContent = 'đã dừng · worker 0/32';
    line('warnl', '[stop] dừng bot theo lệnh người dùng');
  }
  runBtn.addEventListener('click', start);
  stopBtn.addEventListener('click', stop);
  if (elAcc) elAcc.textContent = state.acc.toLocaleString('vi-VN');
  if (elUptime) elUptime.textContent = '00:00:00';
  line('info', '[ready] panel đã nạp. bấm "CHẠY BOT" để bắt đầu.');
})();