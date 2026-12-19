// NerdCred's own pixel-art mascot: a little nerd, dressed up for each genre.
// Drawn in code on a 24x24 grid, so every title gets art without anyone drawing by hand.
// All original: genre archetypes only (wizard, space explorer, detective...), never real characters.

const C = {
  skin: '#f3c59f', skinD: '#d99d76', hair: '#5b3a24', dark: '#1d1b2b', lens: '#cfe9ff', white: '#ffffff',
  mouth: '#9b4637', shirt: '#2f80d1', shirtD: '#1f5f9f', gold: '#ffcf3f', goldD: '#d79b1b', red: '#e84545',
}

function draw(costume) {
  const px = new Map()
  const set = (x, y, c) => (c ? px.set(`${x},${y}`, c) : px.delete(`${x},${y}`))
  const rect = (x, y, w, h, c) => { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) set(x + i, y + j, c) }

  // --- base nerd ---
  const shirt = { wizard: '#6a3fc1', space: '#dfe4ee', detective: '#b5874f', racer: '#1d1b2b', crown: C.shirt, knight: '#9aa3b5', sports: '#2bb673' }[costume] || C.shirt
  rect(5, 19, 14, 5, shirt); rect(4, 20, 1, 4, shirt); rect(19, 20, 1, 4, shirt)
  rect(10, 17, 4, 2, C.skinD)                                     // neck
  rect(6, 8, 12, 10, C.skin); set(6, 8, null); set(17, 8, null); set(6, 17, null); set(17, 17, null)
  set(5, 12, C.skin); set(5, 13, C.skinD); set(18, 12, C.skin); set(18, 13, C.skinD)  // ears
  rect(6, 5, 12, 4, C.hair); rect(5, 7, 1, 4, C.hair); rect(18, 7, 1, 4, C.hair); set(11, 4, C.hair); set(12, 4, C.hair); set(12, 3, C.hair)
  for (const x0 of [6, 13]) { rect(x0, 10, 5, 4, C.dark); rect(x0 + 1, 11, 3, 2, C.lens) }   // big glasses
  rect(11, 11, 2, 1, C.dark)
  set(9, 12, C.dark); set(16, 12, C.dark)                         // eyes
  set(8, 11, C.white); set(15, 11, C.white)                       // lens shine
  rect(10, 15, 4, 1, C.mouth); set(11, 16, C.white); set(12, 16, C.white)  // grin + buck teeth
  if (!['space', 'knight'].includes(costume)) { rect(14, 20, 2, 2, C.white); set(14, 19, C.red); set(15, 19, '#3d6cf0') }   // pocket protector

  // --- costumes ---
  if (costume === 'wizard') {
    for (let y = 0; y <= 5; y++) rect(12 - (1 + y), y, 2 + 2 * y, 1, '#6a3fc1')
    rect(3, 6, 18, 2, '#4b2a91'); set(11, 3, C.gold); set(12, 2, C.gold); set(13, 4, C.gold)
    rect(7, 16, 10, 4, '#ecebf4'); rect(8, 20, 8, 2, '#ecebf4'); rect(10, 15, 4, 1, C.mouth)
    rect(20, 8, 1, 16, '#8a5a2b'); rect(19, 6, 3, 2, '#7fd6ff')    // staff with glowing tip
  }
  if (costume === 'space') {
    for (let x = 4; x <= 19; x++) { set(x, 2, '#c8d0e0'); set(x, 19, '#c8d0e0') }
    for (let y = 2; y <= 19; y++) { set(3, y, '#c8d0e0'); set(20, y, '#c8d0e0') }
    set(3, 2, null); set(20, 2, null); set(3, 19, null); set(20, 19, null)
    set(12, 1, '#c8d0e0'); set(12, 0, C.red)                      // antenna
    rect(9, 21, 2, 1, '#3ddc84'); rect(13, 21, 2, 1, '#ffb43d')    // suit lights
  }
  if (costume === 'detective') {
    rect(6, 3, 12, 4, '#6b5a45'); rect(3, 7, 18, 1, '#4a3d2f'); rect(6, 6, 12, 1, '#2a2420'); rect(9, 3, 6, 1, '#7d6a52')
    set(7, 19, '#8a6a3c'); set(8, 20, '#8a6a3c'); set(16, 19, '#8a6a3c'); set(15, 20, '#8a6a3c')     // lapels
    rect(19, 16, 3, 3, '#cfd6e6'); rect(20, 17, 1, 1, '#9fe0ff'); set(18, 19, '#6b5a45'); set(17, 20, '#6b5a45')  // magnifier
  }
  if (costume === 'racer') {
    rect(5, 3, 14, 7, C.red); rect(4, 5, 1, 7, C.red); rect(19, 5, 1, 7, C.red); rect(11, 3, 2, 7, C.white)
    for (let x = 5; x < 19; x++) for (let y = 19; y < 24; y++) if ((x + y) % 2) set(x, y, C.white)  // checkered suit
  }
  if (costume === 'crown') {
    rect(7, 2, 10, 3, C.gold); rect(7, 4, 10, 1, C.goldD)
    for (const x of [7, 11, 12, 16]) set(x, 1, C.gold)
    set(9, 3, C.red); set(12, 3, '#3d6cf0'); set(14, 3, '#3ddc84')
  }
  if (costume === 'knight') {
    rect(5, 3, 14, 7, '#aab3c5'); rect(5, 9, 1, 6, '#aab3c5'); rect(18, 9, 1, 6, '#aab3c5'); rect(11, 3, 2, 2, '#e84545'); set(12, 1, '#e84545'); set(12, 2, '#e84545')
    rect(2, 16, 4, 6, '#cfd6e6'); rect(3, 17, 2, 4, C.red)        // shield
  }
  if (costume === 'sports') {
    rect(6, 4, 12, 4, '#2bb673'); rect(4, 8, 8, 1, '#1d8a55'); set(12, 5, C.white)
    rect(11, 19, 2, 1, C.white); set(12, 20, C.gold)               // whistle
  }
  return px
}

export const COSTUMES = ['nerd', 'wizard', 'space', 'detective', 'racer', 'knight', 'sports', 'crown']

export default function NerdAvatar({ costume = 'nerd', tint = '#2f80d1', size = 96, label }) {
  const px = draw(costume)
  return (
    <svg className="nerd-avatar" width={size} height={size} viewBox="-2 -2 28 28" role="img" aria-label={label || `${costume} nerd`} shapeRendering="crispEdges">
      <rect x="-2" y="-2" width="28" height="28" rx="5" fill={tint} opacity=".22" />
      <rect x="-1.5" y="-1.5" width="27" height="27" rx="4.5" fill="none" stroke={tint} strokeWidth="1" />
      {[...px].map(([k, c]) => { const [x, y] = k.split(',').map(Number); return <rect key={k} x={x} y={y} width="1.02" height="1.02" fill={c} /> })}
    </svg>
  )
}
