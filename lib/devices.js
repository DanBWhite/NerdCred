// Handhelds you can add in Retro Corner. kind 'deck' = Valve's official Steam Deck rating;
// kind 'emuready' = community reports from EmuReady (looked up by brand + model name).
export const DEVICES = [
  { key: 'retroid-pocket-nova', name: 'Retroid Pocket Nova', brand: 'Retroid', model: 'Pocket Nova', kind: 'emuready' },
  { key: 'retroid-pocket-6', name: 'Retroid Pocket 6', brand: 'Retroid', model: 'Pocket 6', kind: 'emuready' },
  { key: 'retroid-pocket-5', name: 'Retroid Pocket 5', brand: 'Retroid', model: 'Pocket 5', kind: 'emuready' },
  { key: 'retroid-pocket-mini', name: 'Retroid Pocket Mini', brand: 'Retroid', model: 'Pocket Mini', kind: 'emuready' },
  { key: 'ayn-thor', name: 'AYN Thor', brand: 'AYN', model: 'Thor', kind: 'emuready' },
  { key: 'ayn-odin-3', name: 'AYN Odin 3', brand: 'AYN', model: 'Odin 3', kind: 'emuready' },
  { key: 'ayn-odin-2', name: 'AYN Odin 2', brand: 'AYN', model: 'Odin 2', kind: 'emuready' },
  { key: 'steam-deck', name: 'Steam Deck', brand: 'Valve', model: 'Steam Deck', kind: 'deck' },
]
export const deviceByKey = key => DEVICES.find(d => d.key === key) || null
