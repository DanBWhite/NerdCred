// Handhelds you can add in Retro Corner. kind 'deck' = Valve's official Steam Deck rating;
// kind 'emuready' = community reports from EmuReady (looked up by brand + model name).
// gpu: the graphics chip. Reports are pooled across every handheld with the same chip, since a game that runs on
// one Adreno 740 handheld runs the same on the others; you still pick your own device.
export const DEVICES = [
  { key: 'retroid-pocket-nova', gpu: 'adreno-740', name: 'Retroid Pocket Nova', brand: 'Retroid', model: 'Pocket Nova', kind: 'emuready' },
  { key: 'retroid-pocket-6', gpu: 'adreno-740', name: 'Retroid Pocket 6', brand: 'Retroid', model: 'Pocket 6', kind: 'emuready' },
  { key: 'retroid-pocket-5', gpu: 'adreno-650', name: 'Retroid Pocket 5', brand: 'Retroid', model: 'Pocket 5', kind: 'emuready' },
  { key: 'retroid-pocket-mini', gpu: 'adreno-650', name: 'Retroid Pocket Mini', brand: 'Retroid', model: 'Pocket Mini', kind: 'emuready' },
  { key: 'ayn-thor', gpu: 'adreno-740', name: 'AYN Thor', brand: 'AYN', model: 'Thor', kind: 'emuready' },
  { key: 'ayn-odin-3', gpu: 'adreno-830', name: 'AYN Odin 3', brand: 'AYN', model: 'Odin 3', kind: 'emuready' },
  { key: 'ayn-odin-2', gpu: 'adreno-740', name: 'AYN Odin 2', brand: 'AYN', model: 'Odin 2', kind: 'emuready' },
  { key: 'ayn-odin-2-mini', gpu: 'adreno-740', name: 'AYN Odin 2 Mini', brand: 'AYN', model: 'Odin 2 Mini', kind: 'emuready' },
  { key: 'ayn-odin-2-portal', gpu: 'adreno-740', name: 'AYN Odin 2 Portal', brand: 'AYN', model: 'Odin 2 Portal', kind: 'emuready' },
  { key: 'ayn-odin-3-portal', gpu: 'adreno-830', name: 'AYN Odin 3 Portal', brand: 'AYN', model: 'Odin 3 Portal', kind: 'emuready' },
  { key: 'ayaneo-pocket-fit', gpu: 'adreno-750', name: 'AYANEO Pocket FIT', brand: 'AYANEO', model: 'Pocket FIT', kind: 'emuready' },
  { key: 'ayaneo-pocket-fit-elite', gpu: 'adreno-830', name: 'AYANEO Pocket FIT Elite', brand: 'AYANEO', model: 'Pocket FIT Elite', kind: 'emuready' },
  { key: 'anbernic-rg556', gpu: 'mali-g57-t820', name: 'Anbernic RG556', brand: 'Anbernic', model: 'RG556', kind: 'emuready' },
  { key: 'anbernic-rg406h', gpu: 'mali-g57-t820', name: 'Anbernic RG406H', brand: 'Anbernic', model: 'RG406H', kind: 'emuready' },
  { key: 'anbernic-rg406v', gpu: 'mali-g57-t820', name: 'Anbernic RG406V', brand: 'Anbernic', model: 'RG406V', kind: 'emuready' },
  { key: 'anbernic-rg-cube', gpu: 'mali-g57-t820', name: 'Anbernic RG Cube', brand: 'Anbernic', model: 'RG Cube', kind: 'emuready' },
  { key: 'steam-deck', name: 'Steam Deck', brand: 'Valve', model: 'Steam Deck', kind: 'deck' },
]
export const deviceByKey = key => DEVICES.find(d => d.key === key) || null

// Each chip: its display name, and other handhelds with the same chip that EmuReady has reports for
// (not offered in the picker, only used to find more reports)
export const GPUS = {
  'adreno-740': { name: 'Adreno 740', also: [] },
  'adreno-750': { name: 'Adreno 750', also: [] },
  'adreno-830': { name: 'Adreno 830', also: [] },
  'adreno-650': { name: 'Adreno 650', also: [] },
  'mali-g57-t820': { name: 'Unisoc T820', also: [] },
}

// Every handheld (brand + model) that shares this device's chip, the device itself first
export function chipSiblings(dev) {
  if (!dev?.gpu) return dev ? [{ brand: dev.brand, model: dev.model }] : []
  const same = DEVICES.filter(d => d.gpu === dev.gpu).sort((a, b) => (a.key === dev.key ? -1 : b.key === dev.key ? 1 : 0))
  return [...same.map(d => ({ brand: d.brand, model: d.model })), ...(GPUS[dev.gpu]?.also || []).map(([brand, model]) => ({ brand, model }))]
}
export const chipName = dev => GPUS[dev?.gpu]?.name || null

// Brands in the order the device picker shows them
export const BRANDS = ['Retroid', 'AYN', 'Anbernic', 'AYANEO', 'Valve']
