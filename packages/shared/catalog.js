export const categories = [
  'Entertainment',
  'Music',
  'Education',
  'Productivity',
  'Artificial Intelligence',
  'Cloud Storage',
  'Developer Tools',
  'Fitness',
  'Gaming',
  'Utilities',
  'Other',
]
export const cycles = { Monthly: 1, Quarterly: 3, Yearly: 12 }
export const catalog = {
  Netflix: [0, 'netflix.com', 'Video streaming'],
  'Amazon Prime': [0, 'primevideo.com', 'Video streaming', 'Shopping'],
  Spotify: [1, 'open.spotify.com', 'Music streaming', 'Podcasts'],
  'YouTube Premium': [0, 'youtube.com', 'Music streaming', 'Ad-free video'],
  ChatGPT: [4, 'chatgpt.com', 'AI assistant'],
  Canva: [3, 'canva.com', 'Design'],
  'Google One': [5, 'one.google.com', 'Cloud storage'],
  'Microsoft 365': [3, 'microsoft365.com', 'Cloud storage', 'Office productivity'],
  'Apple Music': [1, 'music.apple.com', 'Music streaming'],
  JioHotstar: [0, 'hotstar.com', 'Video streaming'],
  'Adobe Creative Cloud': [3, 'adobe.com', 'Design'],
  'GitHub Copilot': [6, 'github.com', 'Code completion'],
  Coursera: [2, 'coursera.org', 'Online courses'],
  Udemy: [2, 'udemy.com', 'Online courses'],
  Notion: [3, 'notion.so', 'Notes'],
}
export const domains = Object.values(catalog)
  .slice(0, 6)
  .map((x) => x[1])
export const day = (time = Date.now()) =>
  new Date(+new Date(time) + 19800000).toISOString().slice(0, 10)
export const shift = (date, n) =>
  new Date(Date.parse(date) + n * 86400000).toISOString().slice(0, 10)
export function suggestion(name) {
  let [i, domain, ...benefits] = Object.hasOwn(catalog, name) ? catalog[name] : [10, '']
  return { name, category: categories[i], domain, benefits }
}
