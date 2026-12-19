// Google AdSense. Ads only appear once ADSENSE_CLIENT (ca-pub-...) and ADSENSE_SLOT are set
// (Parameter Store /nerdcred/adsense-client and /nerdcred/adsense-slot) and Google has approved the site.
// Before that, a browser that opens /ads/preview sees grey boxes in each slot to check the layout (cookie read in the browser).

export const ADS_PREVIEW_COOKIE = 'nc_adpreview'
export const adsenseClient = () => (/^ca-pub-\d{10,20}$/.test(process.env.ADSENSE_CLIENT || '') ? process.env.ADSENSE_CLIENT : null)
export const adsenseSlot = () => (/^\d{6,12}$/.test(process.env.ADSENSE_SLOT || '') ? process.env.ADSENSE_SLOT : null)

export const adsLive = () => Boolean(adsenseClient() && adsenseSlot())

export const AD_SIZES = {
  rail: { w: 300, h: 600, label: 'Right rail · 300×600', where: 'desktop' },
  footer: { w: 728, h: 90, label: 'Footer · 728×90', mobile: { w: 320, h: 100, label: 'Footer · 320×100' } },
  inline: { w: 300, h: 250, label: 'In-page · 300×250', where: 'mobile' },
}
