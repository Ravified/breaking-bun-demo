export const site = {
  name: 'Breaking Bun',
  legalName: 'Breaking Bun',
  previousName: 'Brookton Burger Co',
  tagline: "Perth's underground burger lab",
  description:
    'Breaking Bun is the Kelmscott burger lab from the Brookton Burger Co crew. Smash burgers, crispy chicken, vegan formulas, loaded fries and shakes at 2853 Albany Hwy.',
  url: 'https://breakingbun.com.au',
  square: 'https://breakingbun.square.site/',
  squareOrder: 'https://breakingbun.square.site/s/order',
  email: 'info@breakingbun.com.au',
  phoneDisplay: '0423 347 459',
  phoneIntl: '+61 423 347 459',
  phoneTel: '+61423347459',
  address: {
    street: '2853 Albany Hwy',
    suburb: 'Kelmscott',
    state: 'WA',
    postcode: '6111',
    country: 'Australia',
    full: '2853 Albany Hwy, Kelmscott WA 6111',
  },
  geo: {
    latitude: -32.114971,
    longitude: 116.014465,
  },
  maps: {
    google:
      'https://www.google.com/maps/dir/?api=1&destination=2853+Albany+Hwy%2C+Kelmscott+WA+6111',
    apple: 'https://maps.apple.com/?daddr=2853+Albany+Hwy,+Kelmscott+WA+6111',
    embed:
      'https://maps.google.com/maps?q=2853+Albany+Hwy,+Kelmscott+WA+6111&z=16&output=embed',
    review:
      'https://www.google.com/maps/search/?api=1&query=Breaking+Bun+2853+Albany+Hwy+Kelmscott+WA+6111',
  },
  social: {
    facebook: 'https://www.facebook.com/Breakingbun',
    instagram: 'https://www.instagram.com/breakingbun.co/',
    instagramHandle: '@breakingbun.co',
  },
  reputation: {
    rating: 4.6,
    reviewCount: 395,
    facebookFollowers: 797,
  },
  service: {
    pickup: true,
    dineInNote: 'Square lists dine-in and takeaway. Delivery is switched off.',
    prepMinutes: 15,
  },
  hoursNote:
    'Pickup hours below are the current Square hours and may still be soft-opening hours.',
  timezone: 'Australia/Perth',
} as const;

export const weeklyHours = [
  { day: 'Monday', label: 'Closed', closed: true },
  { day: 'Tuesday', label: '5:00 pm to 7:45 pm', closed: false },
  { day: 'Wednesday', label: '5:00 pm to 7:45 pm', closed: false },
  { day: 'Thursday', label: '5:00 pm to 7:45 pm', closed: false },
  { day: 'Friday', label: '5:00 pm to 8:15 pm', closed: false },
  { day: 'Saturday', label: '11:30 am to 2:15 pm, 5:00 pm to 8:15 pm', closed: false },
  { day: 'Sunday', label: '11:00 am to 2:15 pm, 5:00 pm to 7:45 pm', closed: false },
] as const;

export const faqs = [
  {
    q: 'Where is Breaking Bun in Kelmscott?',
    a: 'Breaking Bun is at 2853 Albany Hwy, Kelmscott WA 6111. Use Google Maps or Apple Maps for directions, or call 0423 347 459 if you need help finding the lab.',
  },
  {
    q: 'What are the pickup hours?',
    a: 'The lab is closed on Monday. Tuesday to Thursday pickup runs 5:00 pm to 7:45 pm. Friday runs 5:00 pm to 8:15 pm. Saturday runs 11:30 am to 2:15 pm and 5:00 pm to 8:15 pm. Sunday runs 11:00 am to 2:15 pm and 5:00 pm to 7:45 pm. These are the current Square pickup hours.',
  },
  {
    q: 'How do I order for pickup?',
    a: 'Build a Lab Tray and check out with Square or Stripe, or order on Square Online at breakingbun.square.site. Prep time is about 15 minutes. Delivery is switched off, so orders are for pickup at the Kelmscott lab. Square also lists dine-in and takeaway.',
  },
  {
    q: 'Do you have vegan burgers?',
    a: 'Yes. Vegan lab production includes F (FLUORINE) and O2 (OXYGEN), both A$25.00, with a plant-based patty and vegan cheddar. Vegan aioli is also on the Catalysts list.',
  },
  {
    q: 'Do you have kids meals?',
    a: "Yes. Mini formula includes Kid's Chicken Nuggets and Fries, Kid's beef formula, and Kid's chicken formula, each A$12.50.",
  },
  {
    q: 'Is Breaking Bun the same crew as Brookton Burger Co?',
    a: 'Yes. Breaking Bun is the Brookton Burger Co crew returning to Kelmscott under a new name, with smash burgers, crispy chicken and classified reactions.',
  },
  {
    q: 'Can I get a gluten-free bun?',
    a: 'Square lists gluten-free options. On burger formulas, Level up includes Add GF Bun for A$3.50. Ask the lab if you need to confirm a specific formula.',
  },
  {
    q: 'Do you deliver to Armadale, Gosnells or the Perth Hills?',
    a: 'Delivery is switched off on Square. Guests from Kelmscott, Armadale, Gosnells and the Perth Hills can order ahead and pick up at 2853 Albany Hwy.',
  },
  {
    q: 'How do I call or email the lab?',
    a: 'Call 0423 347 459 or email info@breakingbun.com.au. For catering and private drops, use the catering enquiry page.',
  },
] as const;

export const nav = [
  { href: '/menu', label: 'Lab menu' },
  { href: '/story', label: 'Story' },
  { href: '/visit', label: 'Find the lab' },
  { href: '/loyalty', label: 'Lab Pass' },
  { href: '/catering', label: 'Catering' },
] as const;
