// Bộ phát nhạc nền YouTube IFrame API (hỗ trợ Bật/Tắt, Chỉnh âm lượng và Tua nhạc)
// Video mặc định: TỔNG HỢP NHẠC DRILL (ID: ZtT2gpkqx0I)

const BGM_STATE_KEY = "hcugaming_bgm_enabled";
const BGM_VOL_KEY = "hcugaming_bgm_volume";
const YOUTUBE_VIDEO_ID = "ZtT2gpkqx0I";
const YOUTUBE_TRACK_LABEL = "Nhạc Drill Mix";

function formatTime(sec) {
  const s = Math.max(0, Math.floor(Number(sec || 0)));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

class YouTubeBgmPlayer {
  constructor(onStateChange, onProgress) {
    this.onStateChange = onStateChange;
    this.onProgress = onProgress;
    this.isPlaying = false;
    this.wantPlay = false;
    this.ytPlayer = null;
    this.ytReady = false;
    this.ytApiLoading = false;
    this.volume = this.loadVolume();
    this.progressTimer = null;
    this.fallbackCtx = null;
    this.fallbackGain = null;
    this.fallbackTimer = null;
    this.fallbackStep = 0;
    this.useFallback = false;
  }

  loadVolume() {
    try {
      const v = Number(localStorage.getItem(BGM_VOL_KEY));
      return Number.isFinite(v) && v >= 0 && v <= 1 ? v : 0.45;
    } catch (e) {
      return 0.45;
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
    if (this.ytPlayer && this.ytReady && typeof this.ytPlayer.setVolume === "function") {
      this.ytPlayer.setVolume(Math.round(vol * 100));
    }
    if (this.fallbackGain && this.fallbackCtx) {
      this.fallbackGain.gain.setTargetAtTime(vol * 0.45, this.fallbackCtx.currentTime, 0.05);
    }
  }

  seekTo(seconds) {
    if (!this.ytPlayer || !this.ytReady || typeof this.ytPlayer.seekTo !== "function") {
      if (!this.isPlaying) this.start();
      return;
    }
    const dur = Number(this.ytPlayer.getDuration?.() || 0);
    const target = Math.max(0, dur > 0 ? Math.min(seconds, dur - 1) : seconds);
    this.ytPlayer.seekTo(target, true);
    if (this.onProgress) this.onProgress(target, dur);
  }

  seekBy(deltaSeconds) {
    if (!this.ytPlayer || !this.ytReady || typeof this.ytPlayer.getCurrentTime !== "function") {
      if (!this.isPlaying) this.start();
      return;
    }
    const cur = Number(this.ytPlayer.getCurrentTime() || 0);
    this.seekTo(cur + deltaSeconds);
  }

  startProgressLoop() {
    if (this.progressTimer) clearInterval(this.progressTimer);
    this.progressTimer = setInterval(() => {
      if (!this.ytPlayer || !this.ytReady || typeof this.ytPlayer.getCurrentTime !== "function") return;
      const cur = Number(this.ytPlayer.getCurrentTime() || 0);
      const dur = Number(this.ytPlayer.getDuration() || 0);
      if (this.onProgress) this.onProgress(cur, dur);
    }, 800);
  }

  stopProgressLoop() {
    if (this.progressTimer) {
      clearInterval(this.progressTimer);
      this.progressTimer = null;
    }
  }

  ensureYtContainer() {
    let host = document.getElementById("yt-bgm-host");
    if (!host) {
      host = document.createElement("div");
      host.id = "yt-bgm-host";
      host.style.cssText =
        "position:fixed;width:1px;height:1px;opacity:0.001;pointer-events:none;bottom:0;left:0;overflow:hidden;";
      const inner = document.createElement("div");
      inner.id = "yt-bgm-iframe";
      host.appendChild(inner);
      document.body.appendChild(host);
    }
  }

  loadYouTubeApi() {
    if (window.YT && window.YT.Player) {
      this.initYtPlayer();
      return;
    }
    if (this.ytApiLoading) return;
    this.ytApiLoading = true;

    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevReady === "function") prevReady();
      this.initYtPlayer();
    };

    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    tag.onerror = () => {
      this.useFallback = true;
      if (this.wantPlay) this.startFallback();
    };
    document.head.appendChild(tag);
  }

  initYtPlayer() {
    if (this.ytPlayer) return;
    this.ensureYtContainer();

    this.ytPlayer = new window.YT.Player("yt-bgm-iframe", {
      height: "1",
      width: "1",
      videoId: YOUTUBE_VIDEO_ID,
      playerVars: {
        autoplay: 0,
        controls: 0,
        loop: 1,
        playlist: YOUTUBE_VIDEO_ID,
        playsinline: 1,
        rel: 0
      },
      events: {
        onReady: (e) => {
          this.ytReady = true;
          e.target.setVolume(Math.round(this.volume * 100));
          const dur = Number(e.target.getDuration?.() || 0);
          if (this.onProgress && dur > 0) this.onProgress(0, dur);
          if (this.wantPlay) {
            e.target.playVideo();
            this.startProgressLoop();
          }
        },
        onStateChange: (e) => {
          if (e.data === window.YT.PlayerState.PLAYING) {
            this.isPlaying = true;
            this.startProgressLoop();
            this.onStateChange();
          } else if (e.data === window.YT.PlayerState.PAUSED) {
            this.isPlaying = false;
            this.stopProgressLoop();
            this.onStateChange();
          } else if (e.data === window.YT.PlayerState.ENDED) {
            e.target.playVideo();
          }
        },
        onError: () => {
          this.useFallback = true;
          if (this.wantPlay) this.startFallback();
        }
      }
    });
  }

  start() {
    this.wantPlay = true;
    this.saveState(true);

    if (this.useFallback) {
      this.startFallback();
      return;
    }

    if (this.ytPlayer && this.ytReady) {
      this.ytPlayer.setVolume(Math.round(this.volume * 100));
      this.ytPlayer.playVideo();
      this.isPlaying = true;
      this.startProgressLoop();
      this.onStateChange();
      return;
    }

    this.isPlaying = true;
    this.onStateChange();
    this.loadYouTubeApi();
  }

  stop() {
    this.wantPlay = false;
    this.isPlaying = false;
    this.saveState(false);
    this.stopProgressLoop();

    if (this.ytPlayer && this.ytReady && typeof this.ytPlayer.pauseVideo === "function") {
      this.ytPlayer.pauseVideo();
    }
    this.stopFallback();
    this.onStateChange();
  }

  startFallback() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!this.fallbackCtx) {
      this.fallbackCtx = new AudioCtx();
      this.fallbackGain = this.fallbackCtx.createGain();
      this.fallbackGain.gain.value = this.volume * 0.45;
      this.fallbackGain.connect(this.fallbackCtx.destination);
    }
    if (this.fallbackCtx.state === "suspended") this.fallbackCtx.resume();
    this.isPlaying = true;
    this.onStateChange();

    const bass = [146.83, 146.83, 116.54, 116.54, 130.81, 130.81, 110.0, 110.0];
    if (this.fallbackTimer) clearInterval(this.fallbackTimer);
    this.fallbackTimer = setInterval(() => {
      if (!this.isPlaying || !this.fallbackCtx) return;
      const now = this.fallbackCtx.currentTime;
      const freq = bass[this.fallbackStep % bass.length] / 2;
      const osc = this.fallbackCtx.createOscillator();
      const gain = this.fallbackCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.35, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      osc.connect(gain);
      gain.connect(this.fallbackGain);
      osc.start(now);
      osc.stop(now + 0.48);
      this.fallbackStep = (this.fallbackStep + 1) % bass.length;
    }, 340);
  }

  stopFallback() {
    if (this.fallbackTimer) {
      clearInterval(this.fallbackTimer);
      this.fallbackTimer = null;
    }
  }
}

function mountBgmWidget() {
  if (document.getElementById("bgm-widget")) return;

  const widget = document.createElement("div");
  widget.id = "bgm-widget";
  widget.className = "bgm-widget";
  widget.innerHTML = `
    <div class="bgm-top-row">
      <button type="button" id="bgm-toggle-btn" class="bgm-toggle-btn" aria-label="Bật hoặc tắt nhạc nền">
        <span id="bgm-icon">🔇</span>
        <span id="bgm-label">Bật ${YOUTUBE_TRACK_LABEL}</span>
      </button>
      <div class="bgm-quick-controls">
        <button type="button" id="bgm-rew-btn" class="bgm-step-btn" title="Tua lùi 15 giây">-15s</button>
        <button type="button" id="bgm-fwd-btn" class="bgm-step-btn" title="Tua tới 15 giây">+15s</button>
        <input
          type="range"
          id="bgm-volume-slider"
          class="bgm-volume-slider"
          min="0"
          max="100"
          value="45"
          title="Chỉnh âm lượng nhạc nền"
          aria-label="Âm lượng nhạc nền"
        />
      </div>
    </div>
    <div id="bgm-seek-row" class="bgm-seek-row" hidden>
      <span id="bgm-cur-time" class="bgm-time">00:00</span>
      <input
        type="range"
        id="bgm-seek-slider"
        class="bgm-seek-slider"
        min="0"
        max="100"
        value="0"
        title="Kéo để tua nhạc"
        aria-label="Thanh tua nhạc"
      />
      <span id="bgm-dur-time" class="bgm-time">00:00</span>
    </div>
  `;
  document.body.appendChild(widget);

  const toggleBtn = document.getElementById("bgm-toggle-btn");
  const iconEl = document.getElementById("bgm-icon");
  const labelEl = document.getElementById("bgm-label");
  const sliderEl = document.getElementById("bgm-volume-slider");
  const seekRow = document.getElementById("bgm-seek-row");
  const seekSlider = document.getElementById("bgm-seek-slider");
  const curTimeEl = document.getElementById("bgm-cur-time");
  const durTimeEl = document.getElementById("bgm-dur-time");
  const rewBtn = document.getElementById("bgm-rew-btn");
  const fwdBtn = document.getElementById("bgm-fwd-btn");

  let isDraggingSeek = false;

  const syncUI = () => {
    if (player.isPlaying) {
      widget.classList.add("playing");
      iconEl.textContent = "🔊";
      labelEl.textContent = YOUTUBE_TRACK_LABEL;
      seekRow.hidden = false;
    } else {
      widget.classList.remove("playing");
      iconEl.textContent = "🔇";
      labelEl.textContent = `Bật ${YOUTUBE_TRACK_LABEL}`;
    }
  };

  const syncProgress = (cur, dur) => {
    if (dur > 0) {
      seekRow.hidden = false;
      seekSlider.max = String(Math.floor(dur));
      durTimeEl.textContent = formatTime(dur);
      if (!isDraggingSeek) {
        seekSlider.value = String(Math.floor(cur));
        curTimeEl.textContent = formatTime(cur);
      }
    }
  };

  const player = new YouTubeBgmPlayer(syncUI, syncProgress);
  sliderEl.value = String(Math.round(player.volume * 100));

  toggleBtn.addEventListener("click", () => {
    if (player.isPlaying) {
      player.stop();
    } else {
      player.start();
    }
  });

  rewBtn.addEventListener("click", () => player.seekBy(-15));
  fwdBtn.addEventListener("click", () => player.seekBy(15));

  seekSlider.addEventListener("pointerdown", () => {
    isDraggingSeek = true;
  });
  seekSlider.addEventListener("input", (e) => {
    isDraggingSeek = true;
    curTimeEl.textContent = formatTime(e.target.value);
  });
  seekSlider.addEventListener("change", (e) => {
    isDraggingSeek = false;
    player.seekTo(Number(e.target.value));
  });

  sliderEl.addEventListener("input", (e) => {
    const val = Number(e.target.value) / 100;
    player.saveVolume(val);
    if (val > 0 && !player.isPlaying) {
      player.start();
    }
  });

  let explicitlyMuted = false;
  try {
    explicitlyMuted = localStorage.getItem(BGM_STATE_KEY) === "0";
  } catch (e) {
    explicitlyMuted = false;
  }

  // Mặc định tự động bật nhạc ngay khi mở web (trừ khi khách đã chủ động bấm tắt)
  if (!explicitlyMuted) {
    player.wantPlay = true;
    player.loadYouTubeApi();

    // Nếu trình duyệt chặn autoplay trước khi có tương tác đầu tiên, tự phát ngay ở cú chạm/click/phím đầu tiên bất kỳ đâu
    const unlockOnFirstInteraction = () => {
      if (player.wantPlay) {
        if (player.ytPlayer && player.ytReady && !player.isPlaying) {
          player.ytPlayer.setVolume(Math.round(player.volume * 100));
          player.ytPlayer.playVideo();
        } else if (!player.isPlaying) {
          player.start();
        }
      }
      ["pointerdown", "keydown", "touchstart"].forEach((evt) =>
        document.removeEventListener(evt, unlockOnFirstInteraction)
      );
    };
    ["pointerdown", "keydown", "touchstart"].forEach((evt) =>
      document.addEventListener(evt, unlockOnFirstInteraction, { once: true, passive: true })
    );
  }

  syncUI();
}

document.addEventListener("DOMContentLoaded", mountBgmWidget);
