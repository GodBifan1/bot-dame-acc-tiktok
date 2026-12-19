/* Audio-only controller for the Vao Bot page.
   Play is requested synchronously inside the trusted button click. */
(() => {
  'use strict';

  const button = document.getElementById('enter');
  const audio = document.getElementById('bot-audio');

  if (!button || !audio) {
    console.error('[audio] Missing #enter or #bot-audio element.');
    return;
  }

  const audioUrl = new URL(
    '/bot-dame-acc-tiktok/bot.mp3?v=20261219-6',
    window.location.origin
  );

  let playPending = false;
  let hasStarted = false;

  audio.pause();
  audio.removeAttribute('src');
  audio.src = audioUrl.href;
  audio.preload = 'auto';
  audio.loop = true;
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

  // Start loading before the tap; the play() call still happens in the tap handler.
  audio.load();

  button.addEventListener('click', () => {
    if (hasStarted || playPending) return;

    playPending = true;
    audio.muted = false;
    audio.volume = 1;

    try {
      audio.currentTime = 0;
    } catch (_) {
      // Some browsers reject seeking until metadata has loaded.
    }

    // Important: do not await fetch(), decodeAudioData(), or any other promise here.
    // The request to play is made synchronously within the user's tap.
    let playResult;
    try {
      playResult = audio.play();
    } catch (error) {
      reportPlaybackError(error);
      return;
    }

    if (playResult && typeof playResult.then === 'function') {
      playResult.then(showPlayingState).catch(reportPlaybackError);
    } else {
      showPlayingState();
    }
  }, { passive: true });
})();