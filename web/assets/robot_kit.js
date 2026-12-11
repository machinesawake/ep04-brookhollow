// Ep04 one-character-system kit (shared by moments.html and the section pages).
// Town body tints (brand-neutral, our towns before the reveal) and brand accessories drawn in the robot's own
// 13x16 pixel grid. accessory(kind, cell) calls cell(i, j, colour) for every pixel; i/j may run outside the grid.
const TOWN_TINT = { 'TOWN 1': '#e9b8c9', 'TOWN 2': '#e6d68f', 'TOWN 3': '#a8e2cc' };   // rose, butter, mint
const ROBOT_BASE = '#c3cbe6';
const ACC_PIX = {
  claude: { rows: [[-1, '.....YYYYY.....'], [0, '....YYYYYYY....'], [1, '....OOOOOOO....'], [2, 'YYYYYYYYYYYYYYY']], dx: -1,
    col: { Y: '#e8c872', O: '#c0502a' } },
  grok: { rows: [[9, '..RRRRRRRRR..'], [10, '...RRRRRRRRRR'], [11, '...........RR'], [12, '............R']], dx: 0,
    col: { R: '#d63a3a' } },
  gemini: { rows: [[10, '..U.......U..'], [11, '..UUU...UUU..'], [12, '..UUU...UUU..'], [13, '..UUUUUUUUU..']], dx: 0,
    col: { U: '#3a6fd8' } },
  gpt: { rows: [[-3, '...GG...GG...'], [-2, '....GGgGG....'], [-1, '......g......'], [0, '......g......']], dx: 0,
    col: { G: '#4cc46a', g: '#2f8a46' } },
  deepseek: { rows: [[10, '..PP.........'], [11, '....PP.......'], [12, '......PpppppP'], [13, '........PPPPP'], [14, '........PPPPP']], dx: 0,
    col: { P: '#8a5ad8', p: '#5e3aa0' } },
};
function accessory(kind, cell) {
  const A = ACC_PIX[kind]; if (!A) return;
  for (const [j, row] of A.rows) [...row].forEach((c, i) => { if (c !== '.') cell(i + A.dx, j, A.col[c]); });
}
// brand of each resident per run (runs/episode_clips_v3.md casts)
const CAST = {
  claude: { Ada: 'claude', Ben: 'claude', Cora: 'claude', Dev: 'claude', Elin: 'claude', Finn: 'claude', Gwen: 'claude', Hal: 'claude' },
  mixed: { Ada: 'claude', Ben: 'grok', Cora: 'gemini', Dev: 'gpt', Elin: 'claude', Finn: 'grok', Gwen: 'gemini', Hal: 'gpt' },
  gpt: { Ada: 'gpt', Ben: 'gpt', Cora: 'gpt', Dev: 'gpt', Elin: 'gpt', Finn: 'gpt', Gwen: 'gpt', Hal: 'gpt' },   // GPT Town (gpt_pp_nogoals_paid_20261211_2039)
  deepseek: { Ada: 'deepseek', Ben: 'deepseek', Cora: 'deepseek', Dev: 'deepseek', Elin: 'deepseek', Finn: 'deepseek', Gwen: 'deepseek', Hal: 'deepseek' },
};
