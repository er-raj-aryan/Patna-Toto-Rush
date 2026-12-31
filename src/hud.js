import { CONFIG } from './config.js';

const $ = (id) => document.getElementById(id);

export function createHud() {
  let toastTimer;
  const touchDevice = window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;

  return {
    onStart(fn) { $('start').addEventListener('click', (e) => { e.currentTarget.blur(); fn(); }); },
    setBest(best) { $('best').textContent = best ? `Best: ₹${best}` : ''; },
    showGame() {
      $('overlay').hidden = true;
      $('hud').hidden = false;
      $('touch').hidden = !touchDevice;
    },
    showGameOver(reason, score, lost, best, [face, line]) {
      $('touch').hidden = true;
      $('toast').classList.remove('show');
      $('overlay').classList.remove('start');
      $('title').textContent = `${face} ${line}`;
      $('reason').textContent = reason;
      $('message').textContent = `You banked ₹${score}.${lost ? ` ₹${lost} in fares spilled onto the road.` : ''}`;
      $('start').textContent = 'Drive again';
      this.setBest(best);
      $('overlay').hidden = false;
    },
    toast([face, line, meaning], info = '') {
      const el = $('toast');
      $('meme-face').textContent = face;
      $('meme-line').textContent = line;
      $('meme-meaning').textContent = info ? `${meaning} · ${info}` : meaning;
      el.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
    },
    race(secondsLeft, drivers) {
      const s = Math.max(0, Math.ceil(secondsLeft));
      const rows = [...drivers].sort((a, b) => b.score - a.score).map((d, i) => `${i + 1}. ${d.name} ₹${d.score}`);
      $('race').textContent = [`⏱ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, ...rows].join('\n');
    },
    update(game, drop, lyric) {
      $('lyric').textContent = lyric;
      const degrees = (game.tilt.angle * 180) / Math.PI;
      const limit = (CONFIG.flipAngle * 180) / Math.PI;
      const over = game.passengers > CONFIG.barricadeLimit;
      $('score').textContent = `₹${game.score}`;
      $('fare').textContent = `On board ₹${game.fare}`;
      $('passengers').textContent = `${game.passengers}/${CONFIG.maxPassengers}${over ? ' - OVERLOADED!' : ''}`;
      $('passengers').classList.toggle('over', over);
      $('multiplier').textContent = `${1 + game.passengers}x${game.boost > 0 ? ` · Boost ${game.boost.toFixed(1)}s` : ''}`;
      $('speed').textContent = Math.round(game.speed * 2.4);
      $('tilt-text').textContent = `${Math.round(Math.abs(degrees))}°`;
      // Needle points the way the body is leaning (positive angle = left).
      $('tilt-needle').style.left = `${50 - Math.max(-1, Math.min(1, degrees / limit)) * 50}%`;
      $('next-drop').textContent = drop.incoming ? `${drop.name} in ${drop.distance} m` : `Next drop: ${drop.name}`;
    },
  };
}
