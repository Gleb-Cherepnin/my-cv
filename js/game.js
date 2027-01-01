// The Codewars solution from the CV. The page prints this very function and plays by it.
function isSolved(board) {
  const lines = [
    board[0],
    board[1],
    board[2],

    [board[0][0], board[1][0], board[2][0]],
    [board[0][1], board[1][1], board[2][1]],
    [board[0][2], board[1][2], board[2][2]],

    [board[0][0], board[1][1], board[2][2]],
    [board[0][2], board[1][1], board[2][0]]
  ];

  for (const line of lines) {
    if (line.every(cell => cell === 1)) return 1;
    if (line.every(cell => cell === 2)) return 2;
  }

  return board.flat().includes(0) ? -1 : 0;
}

window.Game = (() => {
  const el = document.getElementById('board'), src = document.getElementById('src'), out = document.getElementById('verdict');
  const WIN = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const MARK = {
    1: '<svg viewBox="0 0 100 100"><path d="M12 12 88 88"/><path d="M88 12 12 88"/></svg>',
    2: '<svg viewBox="0 0 100 100"><path class="o" d="M50 9a41 41 0 1 1-.1 0"/></svg>'
  };
  let b, busy, words = window.EN, timer;

  const code = isSolved.toString().split('\n').map(t => {
    const s = document.createElement('span'); s.textContent = t; src.append(s); return s;
  });
  const cells = Array.from({ length: 9 }, (_, i) => {
    const c = document.createElement('button'); c.type = 'button';
    c.onclick = () => move(i); el.append(c); return c;
  });
  const grid = a => [a.slice(0, 3), a.slice(3, 6), a.slice(6)];

  function show() {
    const r = isSolved(grid(b));
    const at = { 1: 'return 1', 2: 'return 2', 0: 'return board', '-1': 'return board' }[r];
    code.forEach(s => s.classList.toggle('hit', b.some(Boolean) && s.textContent.includes(at)));
    const hit = src.querySelector('.hit');
    src.scrollTop = hit ? hit.offsetTop - src.clientHeight / 2 : 0;
    out.textContent = `isSolved(board) → ${r}` + ({ 1: ', ' + words.win, 2: ', ' + words.lose, 0: ', ' + words.draw }[r] || '');
    const w = r > 0 && WIN.find(l => l.every(i => b[i] === r));
    el.classList.toggle('over', r !== -1);
    cells.forEach((c, i) => {
      c.disabled = !!b[i] || r !== -1;
      c.classList.toggle('win', !!w && w.includes(i));
      c.setAttribute('aria-label', `${words.cell} ${i + 1}${b[i] ? ': ' + ' XO'[b[i]] : ''}`);
    });
    return r;
  }
  function put(i, who) {
    b[i] = who; cells[i].innerHTML = MARK[who];
    Sound.pluck(i % 6, .6, who === 1 ? 12 : 0);
    return show();
  }
  function bot() {
    const free = b.map((v, i) => v ? -1 : i).filter(i => i >= 0);
    const wins = who => free.find(i => { const t = b.slice(); t[i] = who; return isSolved(grid(t)) === who; });
    // wins if it can, blocks most of the time, so it can be beaten
    return wins(2) ?? (Math.random() < .8 ? wins(1) : undefined) ?? free[Math.random() * free.length | 0];
  }
  function move(i) {
    if (busy || b[i]) return;
    if (put(i, 1) !== -1) return;
    busy = true; timer = setTimeout(() => { busy = false; put(bot(), 2); }, 420);
  }
  function reset() { clearTimeout(timer); busy = false; b = Array(9).fill(0); cells.forEach(c => c.innerHTML = ''); show(); }
  document.getElementById('again').onclick = reset;
  reset();
  return { words(w) { words = w; show(); } };
})();
