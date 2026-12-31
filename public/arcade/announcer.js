/* Shared arcade callouts. Countdown never consumes the round timer. */
(() => {
  let enabled = true;
  try { enabled = localStorage.getItem('levelup-arcade-voice') !== 'off'; } catch (_) {}
  const sounds = Object.fromEntries(['countdown','match','no-match','keep-going','nice-work','level-up'].map(name => [name, new Audio('./audio/' + name + '.mp3')]));
  let current = null, timers = [], overlay = null;
  function refresh() { document.querySelectorAll('[data-arcade-voice]').forEach(button => { button.textContent = enabled ? '🔊 Arcade voice on' : '🔇 Arcade voice off'; button.setAttribute('aria-pressed', String(enabled)); }); }
  function play(name) { if (!enabled || !sounds[name]) return; if (current) { current.pause(); current.currentTime = 0; } current = sounds[name]; current.currentTime = 0; current.play().catch(() => {}); }
  function cancelCountdown() { timers.forEach(clearTimeout); timers = []; if (overlay) overlay.remove(); overlay = null; if (current === sounds.countdown) { current.pause(); current.currentTime = 0; current = null; } }
  function countdown(ready) {
    cancelCountdown();
    overlay = document.createElement('div'); overlay.className = 'arcade-countdown'; overlay.setAttribute('role', 'status'); overlay.setAttribute('aria-live', 'polite');
    overlay.textContent = '3'; document.body.appendChild(overlay); play('countdown');
    [1, 2, 3].forEach((step) => timers.push(setTimeout(() => { if (overlay) overlay.textContent = ['3','2','1','GO!'][step]; }, step * 1000)));
    timers.push(setTimeout(() => { if (overlay) overlay.remove(); overlay = null; timers = []; ready(); }, 3700));
  }
  function mount() { refresh(); document.querySelectorAll('[data-arcade-voice]').forEach(button => button.addEventListener('click', () => { enabled = !enabled; try { localStorage.setItem('levelup-arcade-voice', enabled ? 'on' : 'off'); } catch (_) {} if (!enabled && current) { current.pause(); current.currentTime = 0; } refresh(); })); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
  window.ArcadeAnnouncer = {play, countdown, cancelCountdown};
})();
