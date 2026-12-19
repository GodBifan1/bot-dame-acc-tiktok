(() => {
  'use strict';
  const button = document.getElementById('enter');
  const audio = document.getElementById('bot-audio');
  if (!button || !audio) return;

  let started = false;
  audio.loop = true;
  audio.volume = 1;

  // Called directly by the user's tap. Do not await fetch/decode before play().
  button.addEventListener('click', () => {
    if (started) return;

    audio.currentTime = 0;
    const playRequest = audio.play();
    if (!playRequest || typeof playRequest.then !== 'function') {
      started = true;
      button.classList.add('playing');
      button.textContent = 'ĐANG PHÁT';
      button.setAttribute('aria-pressed', 'true');
      return;
    }

    playRequest.then(() => {
      started = true;
      button.classList.add('playing');
      button.textContent = 'ĐANG PHÁT';
      button.setAttribute('aria-pressed', 'true');
    }).catch((error) => {
      started = false;
      button.classList.remove('playing');
      button.textContent = 'VÀO BOT';
      button.setAttribute('aria-pressed', 'false');
      console.error('Không phát được bot.mp3:', error);
    });
  });

  audio.addEventListener('error', () => {
    console.error('Không tải/giải mã được bot.mp3. Kiểm tra đường dẫn và định dạng file.');
  });
})();