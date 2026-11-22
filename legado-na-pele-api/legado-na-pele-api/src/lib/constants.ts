export const CATEGORIES = ["lettering", "realismo", "boldline", "cicatrizadas"] as const;
export type Category = (typeof CATEGORIES)[number];

export const QUOTE_STATUS = ["novo", "respondido", "fechado"] as const;
export type QuoteStatus = (typeof QUOTE_STATUS)[number];
