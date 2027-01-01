// Adult / erotic wording in a game's name or description: used to keep such games off pages where we can't read a
// store's own adult flag (Free games from GamerPower, Nintendo eShop deals). Mature games (violence, M-rated) stay;
// this only catches sexual / erotic titles. Steam's own "Adult Only Sexual Content" flag is used wherever we have it.
export const ADULT = /\b(hentai|erotic|erotica|eroge|nsfw|porn\w*|sex|sexy|lewd|nude|nudity|naked|strip ?(poker|club|tease)|18\+|adults? only|uncensored|ecchi|waifus?|harem|oppai|busty|bikini|boobs?|hot girls?|sexy girls?)\b/i
export const adultText = (...parts) => ADULT.test(parts.filter(Boolean).join(' '))
