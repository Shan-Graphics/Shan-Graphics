// Only the owner's Google account may enter the admin area. The website code holds a fingerprint
// (SHA-256) of the owner's email instead of the email itself. The real protection is firestore.rules.
export const ADMIN_EMAIL_HASH = '572e85e43696c0f080f05336be81bb05bd583affa33ba82e22c75568f0664e25'

// Sign the admin out after this much inactivity.
export const IDLE_LOGOUT_MS = 20 * 60 * 1000

export const CATEGORIES = ['Flyer', 'Tute', 'Poster', 'Social media poster', 'Banner', 'Other']

export const STATUSES = [
  { id: 'new', label: 'New', color: '#B90D0D' },
  { id: 'progress', label: 'In progress', color: '#D98A00' },
  { id: 'review', label: 'In review', color: '#2F6FE4' },
  { id: 'delivered', label: 'Delivered', color: '#1F9D55' },
]

// Shown until you save your own details in Admin > Settings.
export const DEFAULT_SETTINGS = {
  badge: 'Graphic design studio · Sri Lanka',
  tagline: 'Designs that get you noticed.',
  intro: 'Flyers, posters, social media designs and more, made to look sharp and ready to print or post.',
  about:
    'Shan Graphics is a graphic design studio in Sri Lanka. We design flyers, posters, social media designs and more for businesses, schools and events, and we deliver files ready to print or share.',
  phone: '',
  whatsapp: '',
  email: '',
  location: 'Sri Lanka',
  hours: '',
  instagram: '',
  facebook: '',
  tiktok: '',
  rushPercent: 25,
  extras: [],
  services: [
    { id: 's1', icon: 'Megaphone', title: 'Social media poster design', desc: 'Scroll-stopping poster designs made for social media.', price: '', amount: 0 },
    { id: 's2', icon: 'FileText', title: 'Flyer design', desc: 'Eye-catching flyers and leaflets for events and offers.', price: '', amount: 0 },
    { id: 's3', icon: 'Image', title: 'Poster design', desc: 'Posters that stand out, sized for print.', price: '', amount: 0 },
    { id: 's4', icon: 'Share2', title: 'Social media posts', desc: 'Matching post and story designs for your page.', price: '', amount: 0 },
    { id: 's5', icon: 'PanelTop', title: 'Banner and cover', desc: 'Banners, covers and thumbnails for every platform.', price: '', amount: 0 },
  ],
}
