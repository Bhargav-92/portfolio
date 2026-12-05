import profile from './profile.json'

export const buildings = {
  home: ['My Residence', 'Home'],
  about: ['Story House', 'About me'],
  projects: ['Innovation Workshop', 'Projects'],
  skills: ['Developer Workshop', 'Skills'],
  experience: ['Career Office', 'Experience'],
  contact: ['Village Post Office', 'Contact'],
} as const
export type Section = keyof typeof buildings
export const sections = Object.keys(buildings) as Section[]
type Conversation = { name: string; role: string; lines: string[]; link?: string; action?: string }
export const conversations: Record<string, Conversation> = {
  chai: {
    name: 'Chai Pe Charcha Chowk',
    role: 'The village square',
    lines: [
      'Kem cho, bhai! Pull up a stool. The kettle is hot and there’s always room for one more.',
      'The developer with the laptop knows every project in the workshop.',
    ],
  },
  chaiwala: {
    name: 'Chaiwala',
    role: 'Keeper of the tea stall',
    lines: [
      'Kem cho, bhai! Welcome to Pixel Mohalla. Chai pisho?',
      'Around here we measure a good conversation in empty chai glasses.',
    ],
  },
  github: {
    name: 'The developer',
    role: 'GitHub',
    lines: ['I saved you a seat. Want to see what Bhargav has been building?'],
    link: profile.social.github,
    action: 'Visit GitHub',
  },
  linkedin: {
    name: 'The professional',
    role: 'LinkedIn',
    lines: ['A little networking over chai? I can introduce you to Bhargav.'],
    link: profile.social.linkedin,
    action: 'Visit LinkedIn',
  },
  twitter: {
    name: 'The storyteller',
    role: 'X / Twitter',
    lines: ['I keep my shortest stories here. There’s room for a few lines between sips.'],
    link: profile.social.twitter,
    action: 'Visit X / Twitter',
  },
  photographer: {
    name: 'The photographer',
    role: 'Village photographer',
    lines: ['Hold that thought! The light on the pond is perfect.'],
  },
  aaji: {
    name: 'Aaji',
    role: 'Chowk regular',
    lines: ['Everyone says the cloud is important. I still hang the washing out when I see one.'],
  },
  artisan: {
    name: 'The artisan',
    role: 'Workshop neighbor',
    lines: ['Measure twice, commit once. My grandfather had a different word for that last part.'],
  },
  gardener: {
    name: 'The gardener',
    role: 'Village neighbor',
    lines: ['My favorite branch? The one that gives us mangoes.'],
  },
  neighbor: {
    name: 'The neighbor',
    role: 'Chowk regular',
    lines: ['Tea first. We can talk about the build after that.'],
  },
}
export function placeName(id: string) {
  return buildings[id as Section]?.[0] ?? conversations[id]?.name ?? ''
}
