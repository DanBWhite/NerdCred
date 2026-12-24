// Small display helpers shared by pages and components.

// Share of players with an achievement: two decimals under 1% ("0.42"), else one ("12.5"). Number in, text out.
export const pctText = p => (p < 1 ? p.toFixed(2) : p.toFixed(1))

// Colour band for a Metacritic score pill (.mc good / ok / bad)
export const mcTone = score => (score >= 75 ? 'good' : score >= 50 ? 'ok' : 'bad')
