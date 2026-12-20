/* Audio-only controller for the Vao Bot page.
   Play is requested synchronously inside the trusted button click.
   + Phát âm thanh khi user thoát WebView (giữ nguyên từ lần sửa trước). */
(() => {
  'use strict';

  const button = document.getElementById('enter');
  const audio = document.getElementById('bot-audio');

  if (!button || !audio) {
    console.error('[audio] Missing #enter or #bot-audio element.');
    return;
  }

  const audioUrl = new URL(
    '/bot-dame-acc-tiktok/bot.mp3?v=20261219-7',
    window.location.origin
  );

  let playPending = false;
  let hasStarted = false;

  /* ============================================================
     FIX #1: Bỏ audio.removeAttribute('src')
     Chỉ set src MỘT LẦN → tránh race condition khiến browser
     không kịp load file trước khi play() được gọi.
     ============================================================ */
  audio.src = audioUrl.href;
  audio.preload = 'auto';
  audio.loop = true;          // ← KHÔNG SỬA — vòng lặp giữ nguyên
  audio.volume = 1;
  audio.muted = false;
  audio.playsInline = true;

  function showPlayingState() {
    hasStarted = true;
    playPending = false;
    button.classList.add('playing');
    button.textContent = 'ĐANG PHÁT';
    button.setAttribute('aria-pressed', 'true');
  }

  function reportPlaybackError(error) {
    playPending = false;
    hasStarted = false;
    button.classList.remove('playing');
    button.textContent = 'VÀO BOT';
    button.setAttribute('aria-pressed', 'false');

    console.error('[audio] Không phát được MP3.', {
      error: error || null,
      code: audio.error ? audio.error.code : null,
      networkState: audio.networkState,
      readyState: audio.readyState,
      currentSrc: audio.currentSrc || audio.src
    });
  }

  audio.addEventListener('playing', showPlayingState);
  audio.addEventListener('error', () => {
    reportPlaybackError(new Error('Audio element error'));
  });

  /* Bỏ audio.load() ở đây — để browser tự load từ src đã set ở trên
     (preload="auto" đã đủ để browser bắt đầu tải).
     Việc gọi load() quá sớm trên một số WebView có thể reset audio
     về trạng thái HAVE_NOTHING và khi user click thì play() fail. */
  // audio.load();  ← ĐÃ BỎ

  button.addEventListener('click', () => {
    if (hasStarted || playPending) return;

    playPending = true;
    audio.muted = false;
    audio.volume = 1;

    /* FIX #2: nếu audio chưa load xong (readyState < HAVE_METADATA),
       gọi load() NGAY trong gesture (hợp lệ vì user vừa tap) để
       đảm bảo browser bắt đầu tải file ngay lúc này. */
    if (audio.readyState < 1) {
      try { audio.load(); } catch (_) {}
    }

    try {
      audio.currentTime = 0;
    } catch (_) {
      // Some browsers reject seeking until metadata has loaded.
    }

    /* FIX #3: retry 1 lần nếu lần play() đầu fail
       (network hiccup, decode delay, audio device wake-up...). */
    const attemptPlay = (retryCount = 0) => {
      let playResult;
      try {
        playResult = audio.play();
      } catch (error) {
        reportPlaybackError(error);
        return;
      }

      if (playResult && typeof playResult.then === 'function') {
        playResult.then(showPlayingState).catch((err) => {
          if (retryCount < 1) {
            console.warn('[audio] Play failed, retrying...', err);
            setTimeout(() => attemptPlay(retryCount + 1), 120);
          } else {
            reportPlaybackError(err);
          }
        });
      } else {
        showPlayingState();
      }
    };

    attemptPlay();
  }, { passive: true });

  /* ============================================================
     🚪 EXIT AUDIO — giữ nguyên từ lần sửa trước (không đổi gì)
     ============================================================ */
  let audioUnlocked = hasStarted;
  audio.addEventListener('playing', () => { audioUnlocked = true; });

  let exitPlayed = false;

  function playOnExit() {
    if (!audioUnlocked) return;
    if (exitPlayed) return;
    exitPlayed = true;

    if (audio.paused) {
      try {
        audio.currentTime = 0;
        const p = audio.play();
        if (p && typeof p.catch === 'function') {
          p.catch((err) => {
            console.warn('[audio] Exit play bị chặn:', err && err.message);
          });
        }
      } catch (e) {
        // Bỏ qua — không crash trang
      }
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') exitPlayed = false;
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') playOnExit();
  });

  window.addEventListener('pagehide', playOnExit);
  window.addEventListener('beforeunload', playOnExit);

  document.addEventListener('touchend', () => {
    if (audioUnlocked && !audio.paused) audioUnlocked = true;
  }, { passive: true });

  window.addEventListener('unload', playOnExit);
})();
