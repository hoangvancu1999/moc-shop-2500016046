// Bộ phát nhạc nền sảnh chờ Esports (Web Audio API) — cho phép khách tùy ý Bật / Tắt & chỉnh âm lượng
// Nếu muốn dùng file MP3 riêng, đặt file tại /audio/bgm.mp3 và đổi CUSTOM_MP3_URL bên dưới.

const BGM_STATE_KEY = "hcugaming_bgm_enabled";
const BGM_VOL_KEY = "hcugaming_bgm_volume";
const CUSTOM_MP3_URL = ""; // Ví dụ: "/audio/bgm.mp3"

class EsportsLobbyBgm {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.timer = null;
    this.step = 0;
    this.isPlaying = false;
    this.audioEl = null;
    this.volume = this.loadVolume();
  }

  loadVolume() {
    try {
      const v = Number(localStorage.getItem(BGM_VOL_KEY));
      return Number.isFinite(v) && v >= 0 && v <= 1 ? v : 0.35;
    } catch (e) {
      return 0.35;
    }
  }

  saveState(enabled) {
    try {
      localStorage.setItem(BGM_STATE_KEY, enabled ? "1" : "0");
    } catch (e) {
      // Bỏ qua
    }
  }

  saveVolume(vol) {
    this.volume = vol;
    try {
      localStorage.setItem(BGM_VOL_KEY, String(vol));
    } catch (e) {
      // Bỏ qua
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(vol * 0.45, this.ctx.currentTime, 0.05);
    }
    if (this.audioEl) {
      this.audioEl.volume = vol;
    }
  }

  start() {
    if (this.isPlaying) return;

    if (CUSTOM_MP3_URL) {
      if (!this.audioEl) {
        this.audioEl = new Audio(CUSTOM_MP3_URL);
        this.audioEl.loop = true;
      }
      this.audioEl.volume = this.volume;
      this.audioEl.play().catch(() => {});
      this.isPlaying = true;
      this.saveState(true);
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume * 0.45;
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }

    this.isPlaying = true;
    this.saveState(true);

    // Vòng hòa âm sảnh chờ Esports êm dịu (Dm - Bb - C - Am)
    const bassFreqs = [146.83, 146.83, 116.54, 116.54, 130.81, 130.81, 110.0, 110.0];
    const arpNotes = [
      293.66, 349.23, 440.0, 523.25,
      233.08, 293.66, 349.23, 466.16,
      261.63, 329.63, 392.0, 523.25,
      220.0, 261.63, 329.63, 440.0
    ];

    const tick = () => {
      if (!this.isPlaying || !this.ctx) return;
      const now = this.ctx.currentTime;

      // Bass ấm mỗi 2 nhịp
      if (this.step % 2 === 0) {
        const bassIdx = Math.floor(this.step / 2) % bassFreqs.length;
        this.playTone(bassFreqs[bassIdx] / 2, now, 0.55, "triangle", 0.35);
      }

      // Giai điệu arpeggio nhẹ
      const arpFreq = arpNotes[this.step % arpNotes.length];
      this.playTone(arpFreq, now, 0.28, "sine", 0.16);

      // Hi-hat nhịp điện tử nhẹ
      if (this.step % 2 === 1) {
        this.playSoftPulse(now);
      }

      this.step = (this.step + 1) % 32;
    };

    tick();
    this.timer = setInterval(tick, 320);
  }

  playTone(freq, startTime, duration, type, level) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(level, startTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  playSoftPulse(startTime) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(1100, startTime);
    osc.frequency.exponentialRampToValueAtTime(320, startTime + 0.05);
    gain.gain.setValueAtTime(0.04, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.06);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + 0.07);
  }

  stop() {
    this.isPlaying = false;
    this.saveState(false);
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.audioEl) {
      this.audioEl.pause();
    }
  }
}

function mountBgmWidget() {
  if (document.getElementById("bgm-widget")) return;

  const player = new EsportsLobbyBgm();
  const widget = document.createElement("div");
  widget.id = "bgm-widget";
  widget.className = "bgm-widget";
  widget.innerHTML = `
    <button type="button" id="bgm-toggle-btn" class="bgm-toggle-btn" aria-label="Bật hoặc tắt nhạc nền">
      <span id="bgm-icon">🔇</span>
      <span id="bgm-label">Nhạc nền: Tắt</span>
    </button>
    <input
      type="range"
      id="bgm-volume-slider"
      class="bgm-volume-slider"
      min="0"
      max="100"
      value="${Math.round(player.volume * 100)}"
      title="Chỉnh âm lượng nhạc nền"
      aria-label="Âm lượng nhạc nền"
    />
  `;

  document.body.appendChild(widget);

  const toggleBtn = document.getElementById("bgm-toggle-btn");
  const iconEl = document.getElementById("bgm-icon");
  const labelEl = document.getElementById("bgm-label");
  const sliderEl = document.getElementById("bgm-volume-slider");

  const syncUI = () => {
    if (player.isPlaying) {
      widget.classList.add("playing");
      iconEl.textContent = "🔊";
      labelEl.textContent = "Đang phát nhạc";
    } else {
      widget.classList.remove("playing");
      iconEl.textContent = "🔇";
      labelEl.textContent = "Bật nhạc nền";
    }
  };

  toggleBtn.addEventListener("click", () => {
    if (player.isPlaying) {
      player.stop();
    } else {
      player.start();
    }
    syncUI();
  });

  sliderEl.addEventListener("input", (e) => {
    const val = Number(e.target.value) / 100;
    player.saveVolume(val);
    if (val > 0 && !player.isPlaying) {
      player.start();
      syncUI();
    }
  });

  // Nếu khách từng bật nhạc ở lần trước, tự phát lại nhẹ nhàng ngay khi chạm vào trang
  let wantAutoResume = false;
  try {
    wantAutoResume = localStorage.getItem(BGM_STATE_KEY) === "1";
  } catch (e) {
    wantAutoResume = false;
  }

  if (wantAutoResume) {
    const resumeOnFirstClick = () => {
      if (!player.isPlaying) {
        player.start();
        syncUI();
      }
      document.removeEventListener("pointerdown", resumeOnFirstClick);
    };
    document.addEventListener("pointerdown", resumeOnFirstClick, { once: true });
  }

  syncUI();
}

document.addEventListener("DOMContentLoaded", mountBgmWidget);
