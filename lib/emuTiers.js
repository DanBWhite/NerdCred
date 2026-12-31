// Will a classic run on your handheld? Plain logic, no API: each system needs a certain amount of power to emulate,
// and each handheld's chip has a certain amount. Light systems (8/16-bit, Game Boy family, PS1…) run on every
// handheld we list; mid systems (N64, PSP, Dreamcast, Saturn, DS) need a mid-range chip; heavy ones (PS2,
// GameCube, Wii) need a strong chip and even then it's game by game, so they're only ever "Should run" and
// EmuReady's player reports stay the word on those.

// RetroAchievements system name → how hard it is to emulate (1 light, 2 mid, 3 heavy). Anything not listed is light.
const MID = ['Nintendo 64', 'PlayStation Portable', 'Dreamcast', 'Saturn', 'Nintendo DS', 'Nintendo DSi', 'Arcade',
  '3DO Interactive Multiplayer', 'Atari Jaguar', 'Atari Jaguar CD']
const HEAVY = ['PlayStation 2', 'GameCube', 'Wii']
const SKIP = ['Standalone']   // not emulated systems
export function systemLevel(consoleName) {
  const c = String(consoleName || '')
  if (!c || SKIP.includes(c)) return null
  return HEAVY.includes(c) ? 3 : MID.includes(c) ? 2 : 1
}

// Chip → the hardest level that runs great, and the hardest that should run
const POWER = {
  'adreno-830': { great: 2, should: 3 },
  'adreno-750': { great: 2, should: 3 },
  'adreno-740': { great: 2, should: 3 },
  'adreno-650': { great: 2, should: 3 },
  'mali-g57-t820': { great: 1, should: 2 },   // Unisoc T820 (Anbernic): N64 / PSP / DS mostly fine, PS2 / GameCube aren't
  deck: { great: 2, should: 3 },
}
const powerOf = dev => POWER[dev?.kind === 'deck' ? 'deck' : dev?.gpu] || null

// 'great' | 'should' | null (no claim: check player reports)
export function systemSupport(dev, consoleName) {
  const lvl = systemLevel(consoleName), p = powerOf(dev)
  if (!lvl || !p) return null
  return lvl <= p.great ? 'great' : lvl <= p.should ? 'should' : null
}
export const SUPPORT_LABEL = { great: 'Works great', should: 'Should run' }
