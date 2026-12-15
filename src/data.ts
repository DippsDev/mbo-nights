import { endsAt } from './lib/date'

export type VenueType = 'club' | 'restaurant' | 'warehouse'

export type Artist = {
  id: string
  name: string
  role: string
  bio: string
  image: string
  /** CSS object-position for the card crop, e.g. '50% 0%' to keep a head in frame. Default: centre. */
  imagePosition?: string
}

export type Venue = {
  id: string
  name: string
  type: VenueType
  city: string
  /** Street address for search results, e.g. 'Plot 123, Western Commercial Road'. */
  address?: string
  /** Map pin as 'lat,lng', for the event page's Find location button. */
  coords?: string
  image: string
  blurb: string
}

export type TicketTier = {
  id: string
  name: string
  price: number
  remaining: number
}

export type Night = {
  id: string
  title: string
  artistIds: string[]
  venueId: string
  date: string
  time: string
  /** Closing time, 'HH:MM'. Earlier than `time` means the next morning. The ticket shows "Ended" after it. */
  endsAt?: string
  image: string
  /** Artist music-video cuts and MBO event footage. Drop files in public/video then add paths. */
  clips: string[]
  /** Photos and .mp4 clips from the finished night, shown on its "View the night" globe. Drop files in public/img/nights/<id>/; each clip needs a .jpg poster with the same name. */
  gallery?: string[]
  /** All gallery thumbnails in one image (160px square cells, gallery order), for the View the night globe. */
  gallerySprite?: { src: string; cols: number; rows: number }
  soldOut?: boolean
  /** Only nights with this set can be bought; the rest show "On sale soon". */
  onSale?: boolean
  /**
   * A slot we know is coming but have no details for yet. Shows as a "Coming soon"
   * ticket on the home page and is hidden from event, venue, artist and door pages.
   * To announce it: fill in title, artistIds, venueId, date, time, teaser and tiers,
   * then delete this flag.
   */
  comingSoon?: boolean
  /** A weekly night with no end date. Set `date` to e.g. 'Every Thursday'; it stays upcoming and labeled "Ongoing". */
  ongoing?: boolean
  /** Table booking phone numbers as shown to customers, e.g. '+267 71 689 421'. Each becomes a call button. */
  reserve?: string[]
  /** Shows a VIP ticket whose request form goes to /admin/bookings (no phone numbers needed). */
  vip?: boolean
  /** All White party: the homepage ticket fades between dark and light on a loop. */
  allWhite?: boolean
  teaser: string
  tiers: TicketTier[]
  /** Food and drinks sold on the night. The event page hides the menu when this is empty. */
  menu?: MenuSection[]
}

export type MenuItem = {
  /** Subheading shown above this item, set on the first item of a group. */
  heading?: string
  name: string
  /** Pula. Leave out for items without a set price yet. */
  price?: number
  /** Short line under the name, e.g. 'with chakalaka'. */
  note?: string
  soldOut?: boolean
}

export type MenuSection = {
  title: string
  /** Short name for the menu's category pills, e.g. 'Six-packs'. */
  tab: string
  /** Shown on the ticket stub as FOOD or DRINKS. */
  kind: 'food' | 'drinks'
  /** Fine print under the items, e.g. what a special includes. */
  note?: string
  items: MenuItem[]
}

export type Product = {
  id: string
  name: string
  price: number
  image: string
  drop: string
  soldOut?: boolean
  nightId?: string
  /**
   * A slot we know is coming but have no details for yet. Shows as a "Coming soon"
   * ticket in the shop, with no product page. To launch it: fill in name, price,
   * drop, image and teaser, then delete this flag.
   */
  comingSoon?: boolean
  teaser?: string
}

export const BRAND = 'MBO'
export const BRAND_FULL = 'More Bands On the way'
export const BRAND_KICKER = 'More Bands On the way'
export const BRAND_TAGLINE =
  'Live nights across Gaborone — new acts, real rooms, and the next song always coming.'
export const BRAND_BODY =
  'MBO — More Bands On the way — books live music across Botswana. From restaurant stages to late club floors in Gaborone, we put rising acts in front of people who show up.'

/**
 * Footer "Channels" links. Fill in the real addresses; any left empty are hidden.
 * Email as 'mailto:you@domain.com', WhatsApp as 'https://wa.me/267XXXXXXXX'.
 */
export const CHANNELS: { label: string; href: string }[] = [
  { label: 'Instagram', href: '' },
  { label: 'TikTok', href: '' },
  { label: 'WhatsApp', href: 'https://wa.me/26778756059' },
  { label: 'Email', href: '' },
]

/** Labeled SVG so images never depend on a stock-photo CDN. */
export function placeholder(
  label: string,
  w = 1600,
  h = 900,
  bg = '111111',
  fg = 'd6ff4b',
) {
  const safe = label
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet">
    <rect fill="#${bg}" width="${w}" height="${h}"/>
    <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#${fg}" font-family="Arial,sans-serif" font-size="${Math.round(Math.min(w, h) / 32)}" letter-spacing="3">${safe}</text>
  </svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

/**
 * Home page section panels. `video` is an optional muted background loop — drop an
 * .mp4 in public/video/sections/ and set the path (e.g. '/video/sections/artists.mp4').
 * Leave it '' to show `image` instead. A matching .jpg next to the clip is used as its
 * first frame while it loads.
 */
export const CAPABILITIES: {
  id: string
  title: string
  to: string
  image: string
  video: string
  /** Which part of the clip stays in frame when it's cropped, as CSS object-position. */
  focus?: string
  blurb: string
}[] = [
  {
    id: '01',
    title: 'Shop',
    to: '/shop',
    video: '',
    focus: 'center 62%',
    image: '/img/sections/shop.jpg',
    blurb:
      'Tees, caps, and night prints while the drop lasts — grab merch before the room fills.',
  },
  {
    id: '02',
    title: 'About',
    to: '/about',
    video: '/video/sections/about.mp4',
    focus: 'center 42%',
    image: placeholder('COMING SOON', 1600, 1000, '161616', 'c9a27a'),
    blurb:
      'More Bands On the way — why we book the rooms and keep Gaborone’s calendar moving.',
  },
  {
    id: '03',
    title: 'Artists',
    to: '/artists',
    video: '/video/sections/artists.mp4',
    focus: 'center 32%',
    image: placeholder('COMING SOON', 1600, 1000, '161616', 'f3eee6'),
    blurb:
      'Batswana acts and touring guests we are pushing next — first headliners and familiar names.',
  },
]

export const artists: Artist[] = [
  {
    id: 'artist-01',
    name: 'MBO Rasta',
    role: 'Artist',
    bio: 'MBO Rasta brings the night in live — roots energy for Gaborone rooms that stay open late.',
    image: '/img/artists/mbo-rasta-v3.jpg',
    imagePosition: '50% 0%',
  },
  // FEED THE STREETS lineup. Bios and photos still to come.
  { id: 'artist-03', name: 'Chapu', role: 'Artist', bio: '', image: placeholder(' ', 1200, 1500) },
  { id: 'artist-04', name: 'Double O', role: 'Artist', bio: '', image: placeholder(' ', 1200, 1500) },
  { id: 'artist-05', name: 'Dylan The DJ', role: 'DJ', bio: '', image: placeholder(' ', 1200, 1500) },
  { id: 'artist-06', name: 'Scrapie', role: 'Artist', bio: '', image: placeholder(' ', 1200, 1500) },
  { id: 'artist-07', name: 'MC Bonzah', role: 'MC', bio: '', image: placeholder(' ', 1200, 1500) },
  { id: 'artist-10', name: 'Groove Icons', role: 'DJ', bio: '', image: placeholder(' ', 1200, 1500) },
  { id: 'artist-11', name: 'Whistle God', role: 'Host', bio: '', image: placeholder(' ', 1200, 1500) },
  // THAPONG THURSDAYS lineup. Bios and photos still to come.
  { id: 'artist-12', name: 'Buru Vera', role: 'Artist', bio: '', image: placeholder(' ', 1200, 1500) },
  { id: 'artist-13', name: 'MC Theo', role: 'MC', bio: '', image: placeholder(' ', 1200, 1500) },
  { id: 'artist-14', name: 'Residents', role: 'DJ', bio: '', image: placeholder(' ', 1200, 1500) },
  // THE LOUD HOUSE lineup. Bios, roles and photos still to come.
  { id: 'artist-15', name: 'Basho Vision', role: 'Artist', bio: '', image: placeholder(' ', 1200, 1500) },
  { id: 'artist-16', name: 'Shawn Lee', role: 'Artist', bio: '', image: placeholder(' ', 1200, 1500) },
  { id: 'artist-17', name: 'MC Moxx', role: 'MC', bio: '', image: placeholder(' ', 1200, 1500) },
  // TODO: real roles to come. Photos are cut-outs flattened onto the card colour.
  { id: 'artist-08', name: 'CHAPU', role: 'Artist', bio: '', image: '/img/artists/artist-08.jpg', imagePosition: '50% 0%' },
  { id: 'artist-09', name: 'DOUBLE 0', role: 'Artist', bio: '', image: '/img/artists/artist-09.jpg', imagePosition: '50% 0%' },
]

export const venues: Venue[] = [
  {
    id: 'venue-01',
    name: 'Bull & Bush',
    type: 'club',
    city: 'Gaborone',
    image: placeholder('BULL & BUSH', 1600, 1000),
    blurb:
      'Broadhurst classic — steaks, cold beer, live bands, and the kind of night Gabs still talks about.',
  },
  {
    id: 'venue-02',
    name: 'The Ponds',
    type: 'restaurant',
    city: 'Gaborone',
    image: placeholder('THE PONDS', 1600, 1000, '161616', 'c9a27a'),
    blurb:
      'Western Commercial Road favourite — dinner, live music, DJ sets, and a room that stays late.',
  },
  {
    id: 'venue-03',
    name: 'Bahama Lounge',
    type: 'club',
    city: 'Gaborone',
    image: placeholder('BAHAMA LOUNGE', 1600, 1000, '1a1a1a', 'f3eee6'),
    blurb:
      'CBD lounge energy for bigger bills — lights low, floor open, and the night still going.',
  },
  {
    id: 'venue-04',
    name: 'Table50two',
    type: 'restaurant',
    city: 'Gaborone',
    image: placeholder('TABLE50TWO', 1600, 1000, '161616', 'c9a27a'),
    blurb:
      'Rooftop dining atop iTowers — city views, fine plates, and seated nights with a soundtrack.',
  },
  {
    id: 'venue-05',
    name: 'Red Room',
    type: 'club',
    city: 'Gaborone',
    address: 'Setlhoa Retail Park',
    coords: '-24.599888,25.939213',
    image: placeholder('RED ROOM', 1600, 1000),
    blurb: 'Red Room, a club at Setlhoa Retail Park in Gaborone, turned red for the night when MBO brings live acts and DJs to the floor.',
  },
  {
    id: 'venue-06',
    name: 'Thapong Cafe & Deli',
    type: 'restaurant',
    city: 'Gaborone',
    address: 'Thapong Visual Arts Centre, Plot 10144, Village',
    coords: '-24.625152,25.919488',
    image: placeholder('THAPONG CAFE & DELI', 1600, 1000, '161616', 'c9a27a'),
    blurb: 'Thapong Cafe & Deli in the Village — Thursday nights with MBO Rasta on the decks.',
  },
]

export type TeamMember = {
  id: string
  name: string
  role: string
  image: string
}

/** About page portraits. Swap names, roles and images (e.g. '/images/team/name.jpg') when ready. */
export const team: TeamMember[] = [
  { id: 'member-01', name: 'Kgosi', role: 'EL PATRON', image: '/img/team/member-01.jpg' },
  { id: 'member-02', name: 'MBO Rasta', role: 'BIG BOSS', image: '/img/team/member-02.jpg' },
]

/** Red Room's house menu, one section per printed menu page. */
const RED_ROOM_MENU: MenuSection[] = [
  {
    title: 'Bites & burgers',
    tab: 'Bites',
    kind: 'food',
    items: [
      { heading: 'Starters & snacks', name: 'Loaded Fries', price: 85 },
      { name: 'Crispy Chicken Strips', price: 75, note: '4 pcs' },
      { name: 'Mozzarella Sticks', price: 70, note: '5 pcs' },
      { heading: 'Mini tacos', name: 'Beef Birria Mini Tacos', price: 85 },
      { name: 'Chicken Mini Tacos', price: 75 },
      { name: 'Fish Mini Tacos', price: 80 },
      { heading: 'Chicken wings', name: 'Lemon Pepper Wings', price: 80 },
      { name: 'BBQ Wings', price: 80 },
      { name: 'Buffalo Wings', price: 85 },
      { heading: 'Burgers & Mexican', name: 'Classic Beef Burger & Chips', price: 110 },
      { name: 'Crispy Chicken Burger & Chips', price: 105 },
      { name: 'Chicken Quesadilla', price: 100 },
      { name: 'Beef Nachos', price: 110 },
    ],
  },
  {
    title: 'Grill & pizza',
    tab: 'Grill',
    kind: 'food',
    items: [
      { heading: 'From the grill', name: 'Fish & Chips', price: 115 },
      { name: 'Steak & Chips', price: 175 },
      { name: 'Rump Steak & Chips', price: 185, note: '250g' },
      { name: 'Sirloin Steak & Chips', price: 205, note: '250g' },
      { name: 'T-Bone Steak & Chips', price: 245, note: '350g' },
      { name: 'Grilled Lamb Chops & Chips', price: 195 },
      { name: 'Grilled Pork Chops & Chips', price: 145 },
      { name: 'BBQ Rack of Pork Riblets & Chips', price: 195 },
      { name: 'Sticky BBQ Pork Riblets & Chips', price: 145 },
      { heading: 'Pizzas (30 cm) & sides', name: 'Margherita Pizza', price: 105 },
      { name: 'Vegetarian Pizza', price: 125 },
      { name: 'Diavola Pizza (Salami)', price: 145 },
      { name: 'Creamy Chicken Pizza', price: 145 },
      { name: 'Pesto Pizza', price: 155 },
      { name: 'Garden Side Salad', price: 35 },
      { name: 'Creamy Coleslaw', price: 30 },
      { heading: 'Shareable mixed grill platters', name: 'Steak, Lamb, Wors & Beef Taco Platter', price: 360, note: 'with chips, tomato, salad & sauce' },
      { name: 'Ribs, Pork, Chicken Taco & Strips Platter', price: 350, note: 'with chips, coleslaw & BBQ sauce' },
    ],
  },
  {
    title: 'Cocktails & shooters',
    tab: 'Cocktails',
    kind: 'drinks',
    items: [
      { heading: 'Cocktails', name: 'Long Island', price: 150 },
      { name: 'Long Island (RedBull)', price: 180 },
      { name: 'Clean Sheet', price: 180 },
      { name: 'Barman’s Choice', price: 100 },
      { name: 'Between the Sheets', price: 95 },
      { name: 'Old Fashioned', price: 90 },
      { name: 'Blue Ocean', price: 80 },
      { name: 'Margarita (Shaken/Frozen)', price: 75 },
      { name: 'Sex in the Room', price: 75 },
      { name: 'Strawberry Daiquiri', price: 75 },
      { name: 'Mai Tai', price: 75 },
      { name: 'Negroni', price: 75 },
      { name: 'Cosmopolitan', price: 65 },
      { name: 'Mojito', price: 65 },
      { name: 'Espresso Martini', price: 60 },
      { heading: 'Shooters', name: 'Flaming Lamborghini', price: 80 },
      { name: 'Liquid Cocaine', price: 55 },
      { name: 'Jager Bomb', price: 55 },
      { name: 'Psychopath', price: 35 },
      { name: 'Springbok', price: 30 },
      { name: 'Blowjob', price: 30 },
    ],
  },
  {
    title: 'Wine & whisky',
    tab: 'Wine',
    kind: 'drinks',
    items: [
      { heading: 'Champagne & sparkling wine', name: 'Moet & Chandon Nectar Imperial Rose', price: 2050 },
      { name: 'Moet & Chandon Brut Imperial', price: 1500 },
      { name: 'Veuve Clicquot Rich', price: 2450 },
      { name: 'Veuve Clicquot Yellow Label Brut', price: 1650 },
      { name: 'Graham Beck Brut/Rose', price: 430 },
      { name: 'Prosecco Principessa', price: 450 },
      { name: 'KWV Sparkling Demi-Sec', price: 400 },
      { name: 'Annabelle Cuvee Blanche', price: 350 },
      { name: 'Ice Tropez', price: 150 },
      { name: 'Chateau (White/Sweet Red/Rose)', price: 25 },
      { heading: 'Fine wines (red & white)', name: 'Chocolate Block', price: 650 },
      { name: 'Meerlust', price: 600 },
      { name: 'Rupert & Rothschild', price: 550 },
      { name: 'KWV Classic', price: 550, note: 'Merlot, Pinotage, Shiraz or Cabernet' },
      { name: 'Thelema Merlot', price: 500 },
      { name: 'Kanonkop Kadette Cape Blend', price: 450 },
      { name: 'Alto Estate Rouge', price: 350 },
      { name: 'Fat Bastard', price: 350, note: 'Sauvignon Blanc or Chenin Blanc' },
      { name: 'KWV Chardonnay', price: 350 },
      { heading: 'Cognac & premium whisky', name: 'Hennessy XO', price: 6500 },
      { name: 'Hennessy VSOP', price: 2000 },
      { name: 'Hennessy VS', price: 1500 },
      { name: 'Martell VSOP', price: 2300 },
      { name: 'Martell VS', price: 1650 },
      { name: 'Remy Martin VSOP', price: 2200 },
      { name: 'Glenfiddich 18Y', price: 3600 },
      { name: 'Glenfiddich 15Y', price: 2700 },
      { name: 'Glenfiddich 12Y', price: 2150 },
      { name: 'Jameson Select Reserve', price: 1450 },
      { name: 'Jameson Irish', price: 1000 },
      { name: 'Johnnie Walker Black Label', price: 1150 },
      { name: 'Jack Daniel’s', price: 1100 },
    ],
  },
  {
    title: 'Spirits & liqueurs',
    tab: 'Spirits',
    kind: 'drinks',
    items: [
      { heading: 'Tequila', name: 'Don Julio', price: 2200 },
      { name: 'Olmeca (Gold/Silver/Chocolate)', price: 950 },
      { heading: 'Gin', name: 'Hendrick’s', price: 1250 },
      { name: 'Tanqueray No. Ten', price: 1250 },
      { name: 'Tanqueray Standard', price: 900 },
      { name: 'Gordon’s', price: 600 },
      { heading: 'Vodka', name: 'Absolut Vodka', price: 950 },
      { name: 'Skyy Vodka', price: 850 },
      { name: 'Wyborowa', price: 700 },
      { name: 'Smirnoff 1818', price: 650 },
      { heading: 'Rum', name: 'Bacardi', price: 850 },
      { name: 'Malibu', price: 800 },
      { name: 'Captain Morgan (Dark/Spiced)', price: 750 },
      { heading: 'Brandy', name: 'KWV 10Y', price: 950 },
      { name: 'KWV 3Y', price: 650 },
      { name: 'Klipdrift', price: 750 },
      { name: 'Richelieu', price: 750 },
      { heading: 'Liqueurs', name: 'Jagermeister / Lupin Black Sambuca / Kahlua', price: 750 },
      { name: 'Amarula', price: 650 },
      { name: 'Pimville', price: 650 },
    ],
  },
  {
    title: 'Beers & ciders',
    tab: 'Beers',
    kind: 'drinks',
    items: [
      { heading: 'Lagers & beers (NRB)', name: 'Windhoek Draught', price: 45 },
      { name: 'Heineken / Heineken Silver', price: 40 },
      { name: 'Corona', price: 40 },
      { name: 'Stella Artois', price: 40 },
      { name: 'Carling Black Label', price: 30 },
      { name: 'St Louis', price: 30 },
      { name: 'Castle Lite', price: 30 },
      { name: 'Budweiser', price: 30 },
      { heading: 'Ciders & spirits', name: 'Belgravia Tonic/Dry Lemon', price: 45 },
      { name: 'Aperol Spritz', price: 45 },
      { name: 'Savanna / Hunters Gold / Hunters Dry', price: 40 },
      { name: 'Brutal Fruit Ruby Apple', price: 35 },
      { name: 'Flying Fish', price: 35 },
      { name: 'Bernini Blush/Classic', price: 35 },
    ],
  },
  {
    title: 'Redbull signature mixes',
    tab: 'Redbull',
    kind: 'drinks',
    items: [
      { name: 'Redbull Vodka', price: 70, note: 'Double Smirnoff 1818 Vodka, Redbull Original, lemon slice' },
      { name: 'Watermelon Gin Bull', price: 70, note: 'Double Gordon’s/Old Buck Gin, Redbull Watermelon, lemon wedges' },
      { name: 'Peach Rita', price: 80, note: 'Double Olmeca Silver Tequila, Redbull White Peach, lemon wedges' },
      { name: 'Citrus Paloma', price: 80, note: 'Double Olmeca Silver Tequila, Redbull Citrus Zest, lemon wedges' },
    ],
  },
  {
    title: 'Mocktails & soft drinks',
    tab: 'Soft',
    kind: 'drinks',
    items: [
      { heading: 'Mocktails & refreshers', name: 'Steelworks', price: 55 },
      { name: 'Malawian Shandy', price: 45 },
      { name: 'Rock Shandy', price: 45 },
      { name: 'Passion Fruit / Kola Tonic', price: 45, note: 'with soda or lemonade' },
      { heading: 'Soft drinks & juice', name: 'Appletiser / Grapetiser', price: 25 },
      { name: 'Redbull', price: 25 },
      { name: 'Soft drinks', price: 20, note: 'Coke, Coke Zero, Stoney, Sprite, Fanta, Creme Soda' },
      { name: 'Fruit Juices', price: 20, note: 'Cranberry, Mango-Orange, Orange, Berry Blaze, Apple' },
      { name: 'Schweppes Mixers', price: 15, note: 'Lemonade, Ginger Ale, Tonic, Pink Tonic, Soda' },
      { name: 'Still/Sparkling Water', price: 10 },
      { name: 'Alkaline Water', price: 15 },
    ],
  },
  {
    title: 'Coffee & shakes',
    tab: 'Coffee',
    kind: 'drinks',
    items: [
      { heading: 'Hot drinks & coffee', name: 'Irish Coffee', price: 60, note: 'Single' },
      { name: 'Teas', price: 45, note: 'Five Roses, Rooibos, Green, Chamomile, Earl Grey' },
      { name: 'Cappuccino, single', price: 35 },
      { name: 'Cappuccino, double', price: 45 },
      { name: 'Cafe Latte / Cafe Mocha', price: 40 },
      { name: 'Ice Coffee / Ice Tea', price: 35 },
      { name: 'Espresso, single', price: 25 },
      { name: 'Espresso, double', price: 35 },
      { name: 'Hot Water & Lemon', price: 10 },
      { name: 'Hot Water & Lemon with honey', price: 15 },
      { heading: 'Milkshakes & Don Pedro', name: 'Don Pedro', price: 60, note: 'Amarula, Kahlua, or Whisky' },
      { name: 'Oreo Shake', price: 50 },
      { name: 'Chocolate/Bubblegum/Strawberry Shake', price: 45 },
      { name: 'Vanilla Shake', price: 40 },
    ],
  },
]

export const nights: Night[] = [
  {
    id: 'night-01',
    title: 'FEED THE STREETS',
    artistIds: ['artist-11', 'artist-01', 'artist-03', 'artist-04', 'artist-06', 'artist-10', 'artist-05', 'artist-07'],
    venueId: 'venue-05',
    date: '28 Nov 2026',
    time: '16:00',
    endsAt: '03:00',
    image: placeholder(' ', 1800, 1200),
    // Muted H.264 loop of crowd clips with crossfades (the .jpg beside it is the poster frame).
    // Browsers cache video for 7 days: give a replacement a new file name (-v3, ...) or visitors keep the old one.
    clips: ['/video/nights/night-01-v2.mp4'],
    // Rebuild sprite.webp whenever the gallery list changes (cells follow this order).
    gallerySprite: { src: '/img/nights/night-01/sprite.webp', cols: 8, rows: 6 },
    // 28 phone clips (v-01.mp4 … v-28.mp4, each with a .jpg poster beside it) plus 7 stills (p-01.jpg … p-07.jpg).
    gallery: [
      ...Array.from({ length: 40 }, (_, i) => `/img/nights/night-01/v-${String(i + 1).padStart(2, '0')}.mp4`),
      ...Array.from({ length: 7 }, (_, i) => `/img/nights/night-01/p-${String(i + 1).padStart(2, '0')}.jpg`),
    ],
    onSale: true,
    soldOut: true,
    teaser:
      'Free entry at Red Room, Setlhoa Retail Park. Hosted by Whistle God, with performances by MBO Rasta, Chapu, Double O, Scrapie, Groove Icons and Dylan The DJ, and MC Bonzah on the mic.',
    tiers: [
      { id: 'general', name: 'General', price: 0, remaining: 80 },
    ],
    // From the FEED THE STREETS "Drinks Menu" poster (Red Room).
    menu: [
      {
        title: 'Cocktails & specials',
        tab: 'Cocktails',
        kind: 'drinks',
        items: [
          { name: 'Margarita', price: 75 },
          { name: 'Long Island', price: 120 },
          { name: 'Double shot + mixer + 2 beers', price: 180 },
          { name: 'All beers & ciders six-pack', price: 200 },
        ],
      },
      {
        title: 'Bottles',
        tab: 'Bottles',
        kind: 'drinks',
        note: 'Every bottle comes with 6 mixers.',
        items: [
          { name: 'Hennessy VS', price: 1100 },
          { name: 'Olmeca Gold', price: 1100 },
          { name: 'Jameson Whiskey', price: 1100 },
          { name: 'Tequila + Hennessy VS', price: 2000 },
        ],
      },
    ],
  },
  {
    id: 'night-02',
    title: 'THE LOUD HOUSE - ALL WHITE EDITION',
    artistIds: ['artist-15', 'artist-16', 'artist-03', 'artist-01', 'artist-10', 'artist-17'],
    venueId: 'venue-05',
    date: '18 Dec 2026',
    time: '18:00',
    endsAt: '00:00',
    // VIP requests go to /admin/bookings, so no staff number is published.
    vip: true,
    allWhite: true,
    image: placeholder(' ', 1800, 1200, '161616', 'f3eee6'),
    // Muted loop of six FEED THE STREETS gallery clips (v-06, 12, 18, 24, 30, 36) with crossfades; the last fades back into the first so the loop has no jump. The .jpg beside it is the poster frame.
    clips: ['/video/nights/night-02-v3.mp4'],
    onSale: true,
    teaser:
      'Free entry at Red Room, Setlhoa Retail Park. Theme: All White. Basho Vision, Shawn Lee, Chapu, MBO Rasta and Groove Icons, with MC Moxx on the mic. Tight security.',
    tiers: [
      { id: 'general', name: 'General', price: 0, remaining: 80 },
    ],
    menu: RED_ROOM_MENU,
  },
  {
    id: 'night-05',
    title: 'THAPONG THURSDAYS',
    artistIds: ['artist-01', 'artist-12', 'artist-13', 'artist-14'],
    venueId: 'venue-06',
    date: 'Every Thursday',
    time: '16:00',
    ongoing: true,
    reserve: ['+267 396 0846', '+267 71 689 421', '+267 75 189 107'],
    image: placeholder(' ', 1800, 1200, '161616', 'c9a27a'),
    // Thapong venue clip, then three MBO Rasta booth clips, crossfaded; the last fades back into the first so the loop has no jump.
    clips: ['/video/nights/night-05-v3.mp4'],
    onSale: true,
    teaser:
      'Free entry every Thursday at Thapong Cafe & Deli, Village. MBO Rasta on the decks, with music by Buru Vera, MC Theo and the Residents.',
    tiers: [
      { id: 'general', name: 'General', price: 0, remaining: 80 },
    ],
    menu: [
      {
        title: 'Thursday deals',
        tab: 'Deals',
        kind: 'drinks',
        items: [
          { name: 'All beers & ciders', price: 180 },
          { name: '2 Margaritas + Hubby', price: 250 },
        ],
      },
    ],
  },
  // Placeholder slots until the CEO sends the event list. See `comingSoon` on Night.
  {
    id: 'night-03',
    title: 'Coming soon',
    artistIds: [],
    venueId: '',
    date: '',
    time: '',
    image: placeholder(' ', 1800, 1200, '161616', 'c9a27a'),
    clips: [],
    comingSoon: true,
    teaser: 'Another room, another act — details drop as soon as they are locked.',
    tiers: [],
  },
  {
    id: 'night-04',
    title: 'Coming soon',
    artistIds: [],
    venueId: '',
    date: '',
    time: '',
    image: placeholder(' ', 1800, 1200, '161616', 'd6ff4b'),
    clips: [],
    comingSoon: true,
    teaser: 'More bands on the way. Watch this space.',
    tiers: [],
  },
]

// Placeholder slots until the first merch drop is confirmed. See `comingSoon` on Product.
export const products: Product[] = [
  {
    id: 'product-01',
    name: 'Coming soon',
    price: 0,
    drop: 'Merch drop 01',
    image: placeholder(' ', 1200, 1200),
    comingSoon: true,
    teaser: 'First MBO piece in the works — details land here first.',
  },
  {
    id: 'product-02',
    name: 'Coming soon',
    price: 0,
    drop: 'Merch drop 02',
    image: placeholder(' ', 1200, 1200, '161616', 'f3eee6'),
    comingSoon: true,
    teaser: 'Another one locking in. Watch this space.',
  },
  {
    id: 'product-03',
    name: 'Coming soon',
    price: 0,
    drop: 'Merch drop 03',
    image: placeholder(' ', 1200, 1200, '161616', 'c9a27a'),
    comingSoon: true,
    teaser: 'More merch on the way.',
  },
]

export function getArtist(id: string) {
  return artists.find((a) => a.id === id)
}

export function getVenue(id: string) {
  return venues.find((v) => v.id === id)
}

export function getNight(id: string) {
  return nights.find((n) => n.id === id)
}

export function getProduct(id: string) {
  return products.find((p) => p.id === id)
}

export function artistsFor(night: Night) {
  return night.artistIds.map((id) => getArtist(id)).filter(Boolean) as Artist[]
}

/** Nights with real details — placeholders flagged `comingSoon` are left out. */
export function announcedNights() {
  return nights.filter((n) => !n.comingSoon)
}

export function nightsForVenue(venueId: string) {
  return announcedNights().filter((n) => n.venueId === venueId)
}

/** Flip to true once the shop is live; gates merch cross-sells on event pages. */
export const SHOP_OPEN = false

export function merchForNight(nightId: string) {
  return products.filter((p) => p.nightId === nightId)
}

export function canBuy(night: Night) {
  // A night that has ended is never on sale, even if onSale is still true in the data.
  return !night.comingSoon && Boolean(night.onSale) && !night.soldOut && (Boolean(night.ongoing) || Date.now() < endsAt(night.date, night.time, night.endsAt))
}

export function nextOpenNight() {
  return nights.find(canBuy)
}
