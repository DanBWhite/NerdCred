// NerdCred's own full-body pixel nerd (32×44 grid), drawn in code with simple shading, dressed per title.
// Genre archetypes only (wizard, astronaut, detective, explorer…), never real characters.

const P = {
  outline: '#1a1626', skin: '#f2c19b', skinS: '#d79a73', skinH: '#ffdcc0',
  hair: '#4a2f1d', hairH: '#6e4a2f', frame: '#3a4256', lens: '#d8ecff',
  shirt: '#3d7fd6', shirtS: '#2b5fa8', shirtH: '#6aa3ec', pants: '#39405a', pantsS: '#2a2f44', shoe: '#2a2233', shoeH: '#4a3d52',
  gold: '#ffcc3d', goldS: '#c98f17', white: '#f4f6fb', red: '#e04a4a',
}

function canvas() {
  const px = new Map()
  const set = (x, y, c) => (c ? px.set(`${x},${y}`, c) : px.delete(`${x},${y}`))
  const rect = (x, y, w, h, c) => { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) set(x + i, y + j, c) }
  // filled rect with left highlight, right/bottom shadow and a dark outline
  const shaded = (x, y, w, h, base, shade, hi) => {
    rect(x, y, w, h, base)
    if (shade) { rect(x + w - 2, y, 2, h, shade); rect(x, y + h - 1, w, 1, shade) }
    if (hi) rect(x + 1, y + 1, 1, Math.max(1, h - 3), hi)
  }
  const outline = () => {
    const keys = [...px.keys()]
    for (const k of keys) {
      const [x, y] = k.split(',').map(Number)
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!px.has(`${x + dx},${y + dy}`)) px.set(`${x + dx},${y + dy}`, '#o')
    }
    for (const [k, v] of px) if (v === '#o') px.set(k, P.outline)
  }
  return { px, set, rect, shaded, outline }
}

export const COSTUMES = ['nerd', 'wizard', 'space', 'detective', 'explorer', 'racer', 'knight', 'sports', 'general', 'crown']

function draw(costume) {
  const c = canvas()
  const { set, rect, shaded } = c
  const outfit = {
    wizard: ['#6a3fc1', '#4d2b93', '#8d68dd'], space: ['#e6eaf2', '#b9c1d3', '#ffffff'], detective: ['#b8915a', '#8f6c3d', '#d6b07a'],
    explorer: ['#a3895d', '#7d6741', '#c4a874'], racer: ['#e04a4a', '#a9302f', '#f07a7a'], knight: ['#a8b1c4', '#7d879c', '#d4dbe8'],
    sports: ['#2bb673', '#1d8a55', '#5fd598'], general: ['#4a5a3a', '#35422a', '#6b7d56'],
  }[costume] || [P.shirt, P.shirtS, P.shirtH]
  const long = ['wizard', 'detective'].includes(costume)        // robe / trench coat down to the knees

  // legs + shoes
  shaded(11, 32, 4, 7, P.pants, P.pantsS); shaded(17, 32, 4, 7, P.pants, P.pantsS)
  rect(10, 39, 5, 2, P.shoe); rect(17, 39, 5, 2, P.shoe); set(11, 39, P.shoeH); set(18, 39, P.shoeH)
  // torso
  shaded(9, 21, 14, long ? 15 : 11, outfit[0], outfit[1], outfit[2])
  // arms + hands
  shaded(6, 22, 3, 9, outfit[0], outfit[1]); shaded(23, 22, 3, 9, outfit[0], outfit[1])
  rect(6, 31, 3, 2, P.skin); rect(23, 31, 3, 2, P.skin); set(8, 32, P.skinS); set(25, 32, P.skinS)
  if (!long) { rect(9, 31, 14, 1, P.shoe); set(15, 31, P.gold) }    // belt + buckle
  // neck + head
  rect(14, 19, 4, 2, P.skinS)
  shaded(10, 8, 12, 12, P.skin, P.skinS, P.skinH)
  set(10, 8, null); set(21, 8, null); set(10, 19, null); set(21, 19, null)
  rect(9, 12, 1, 3, P.skin); rect(22, 12, 1, 3, P.skinS)          // ears
  // hair with highlight
  rect(10, 5, 12, 4, P.hair); rect(9, 7, 1, 5, P.hair); rect(22, 7, 1, 5, P.hair); rect(12, 4, 7, 1, P.hair)
  rect(12, 5, 4, 1, P.hairH); set(17, 3, P.hair); set(18, 3, P.hair)
  // eyes, subtle glasses (thin frames), mouth, cheeks
  rect(12, 12, 3, 3, P.lens); rect(17, 12, 3, 3, P.lens)
  for (const x0 of [11, 16]) { rect(x0, 11, 5, 1, P.frame); rect(x0, 15, 5, 1, P.frame); rect(x0, 11, 1, 5, P.frame); rect(x0 + 4, 11, 1, 5, P.frame) }
  set(15, 13, P.frame); set(16, 13, P.frame)
  set(13, 13, P.outline); set(18, 13, P.outline); set(12, 12, P.white); set(17, 12, P.white)
  rect(14, 17, 4, 1, '#a8503f'); set(12, 16, '#f4a58f'); set(19, 16, '#f4a58f')
  if (!['space', 'knight', 'wizard'].includes(costume) && !long) { rect(18, 23, 2, 2, P.white); set(18, 22, P.red); set(19, 22, '#3d6cf0') }  // pocket pens

  // ---- costumes ----
  if (costume === 'wizard') {
    for (let y = 0; y <= 6; y++) rect(16 - (1 + y), y - 1, 2 + 2 * y, 1, '#6a3fc1')
    rect(7, 6, 18, 2, '#4d2b93'); set(15, 1, P.gold); set(16, 3, P.gold); set(14, 4, P.gold)
    rect(11, 17, 10, 5, '#eceaf3'); rect(12, 22, 8, 3, '#eceaf3'); rect(14, 25, 4, 1, '#eceaf3'); rect(14, 17, 4, 1, '#a8503f')
    rect(27, 10, 1, 30, '#8a5a2b'); rect(26, 7, 3, 3, '#7fd6ff'); set(27, 8, P.white)
    rect(9, 26, 14, 1, P.gold)
  }
  if (costume === 'space') {
    for (let x = 8; x <= 23; x++) { set(x, 2, '#c8d4ea'); set(x, 21, '#c8d4ea') }
    for (let y = 3; y <= 20; y++) { set(7, y, '#c8d4ea'); set(24, y, '#c8d4ea') }
    set(9, 4, '#ffffff'); set(10, 3, '#ffffff')
    rect(12, 23, 8, 4, '#2a3550'); set(13, 24, '#3ddc84'); set(15, 24, '#ffb43d'); set(17, 24, '#e04a4a'); rect(13, 26, 6, 1, '#5d7cb8')
    rect(16, 0, 1, 2, '#c8d4ea')
  }
  if (costume === 'detective') {
    rect(9, 4, 14, 4, '#6b5a45'); rect(6, 8, 20, 1, '#4a3d2f'); rect(9, 7, 14, 1, '#2a2420'); rect(11, 4, 10, 1, '#7d6a52')
    for (let i = 0; i < 4; i++) { set(12 + i, 21 + i, '#8f6c3d'); set(19 - i, 21 + i, '#8f6c3d') }
    rect(15, 25, 2, 10, '#8f6c3d')
    rect(26, 27, 4, 4, '#cfd6e6'); rect(27, 28, 2, 2, '#9fe0ff'); set(25, 31, '#6b5a45'); set(24, 32, '#6b5a45')
  }
  if (costume === 'explorer') {
    rect(9, 4, 14, 4, '#d9c79a'); rect(6, 8, 20, 1, '#bfa874'); rect(10, 7, 12, 1, '#8a6f3e'); rect(12, 3, 8, 1, '#d9c79a')   // safari helmet
    for (let i = 0; i < 9; i++) set(10 + i, 21 + i, '#5a4326')                                                              // satchel strap
    rect(20, 28, 5, 4, '#7a5a30'); rect(21, 29, 3, 1, '#a07a45')
    rect(3, 26, 4, 5, '#efe4c4'); rect(4, 27, 2, 1, '#c0392b'); set(5, 29, '#7a5a30')                                       // map
  }
  if (costume === 'racer') {
    rect(9, 3, 14, 8, '#e04a4a'); rect(8, 6, 1, 7, '#e04a4a'); rect(23, 6, 1, 7, '#e04a4a'); rect(15, 3, 2, 8, P.white)
    rect(10, 10, 12, 1, '#2a3550')
    for (let x = 9; x < 23; x++) for (let y = 21; y < 31; y++) if ((x + y) % 2 && y > 26) set(x, y, P.white)
    rect(14, 22, 4, 2, P.white); set(15, 22, P.outline); set(16, 23, P.outline)
  }
  if (costume === 'knight') {
    rect(9, 3, 14, 8, '#a8b1c4'); rect(8, 7, 1, 8, '#a8b1c4'); rect(23, 7, 1, 8, '#a8b1c4'); rect(10, 4, 3, 6, '#d4dbe8')
    rect(15, 0, 2, 3, '#e04a4a'); set(17, 1, '#e04a4a')
    rect(9, 21, 14, 2, '#d4dbe8'); rect(13, 24, 6, 6, '#d4dbe8'); set(15, 26, '#e04a4a'); set(16, 26, '#e04a4a'); set(15, 27, '#e04a4a'); set(16, 27, '#e04a4a')
    rect(1, 23, 5, 8, '#cfd6e6'); rect(2, 24, 3, 6, '#3d6cf0'); rect(3, 25, 1, 4, P.gold)
    rect(27, 14, 1, 17, '#dfe6f2'); rect(25, 30, 5, 1, P.gold); rect(27, 31, 1, 2, '#8a5a2b')
  }
  if (costume === 'sports') {
    rect(9, 4, 14, 4, '#2bb673'); rect(5, 8, 11, 1, '#1d8a55'); set(16, 5, P.white)
    rect(13, 23, 6, 5, P.white); rect(14, 24, 1, 3, '#1d8a55'); rect(16, 24, 2, 1, '#1d8a55'); rect(17, 25, 1, 1, '#1d8a55'); rect(16, 26, 2, 1, '#1d8a55')
    rect(26, 32, 4, 4, '#f08a24'); set(27, 33, '#ffb35c'); rect(26, 34, 4, 1, '#c96a10')
  }
  if (costume === 'general') {
    rect(9, 4, 14, 3, '#4a5a3a'); rect(8, 7, 16, 2, '#35422a'); rect(14, 5, 4, 1, P.gold)
    rect(7, 21, 4, 1, P.gold); rect(21, 21, 4, 1, P.gold)
    rect(12, 24, 2, 2, P.gold); rect(12, 27, 2, 2, '#e04a4a')
  }
  if (costume === 'crown') {
    rect(11, 2, 10, 3, P.gold); rect(11, 4, 10, 1, P.goldS)
    for (const x of [11, 15, 16, 20]) set(x, 1, P.gold)
    set(13, 3, P.red); set(16, 3, '#3d6cf0'); set(18, 3, '#3ddc84')
    rect(5, 22, 2, 16, '#b3262d'); rect(25, 22, 2, 16, '#b3262d'); rect(7, 21, 18, 1, '#b3262d')
  }
  c.outline()
  return c.px
}

// size = rendered width. crop="head" shows just the head for round avatars.
export default function NerdSprite({ costume = 'nerd', tint = '#2f80d1', size = 96, crop, label, frame = true }) {
  const px = draw(costume)
  const vb = crop === 'head' ? '6 -1 20 22' : '-2 -2 36 48'
  const [vx, vy, vw, vh] = vb.split(' ').map(Number)
  return (
    <svg className="nerd-sprite" width={size} height={size * vh / vw} viewBox={vb} role="img" aria-label={label || `${costume} nerd`} shapeRendering="crispEdges">
      {frame && <rect x={vx} y={vy} width={vw} height={vh} rx={crop === 'head' ? vw / 2 : 4} fill={tint} opacity=".2" />}
      {[...px].map(([k, col]) => { const [x, y] = k.split(',').map(Number); return <rect key={k} x={x} y={y} width="1.02" height="1.02" fill={col} /> })}
    </svg>
  )
}
