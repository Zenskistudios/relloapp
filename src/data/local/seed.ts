import { STORY_LIFETIME_MS } from '@/lib/limits'
import type { CategoryId, MediaRef, Post, Story, User } from '../types'
import { defaultSettings, type Database } from './schema'

/**
 * Made-up people and posts, so the app can be tried before there is a backend.
 * Nothing here is news. The screens label these as sample content.
 */

export const DEMO_USER_ID = 'sample-adaeze'
export const DEMO_EMAIL = 'demo@rello.invalid'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/** "Traffic and a tricycle" by Ayoola Salako, free to use under the Unsplash License. */
export const LAGOS_PHOTO: MediaRef = {
  kind: 'image',
  src: 'https://images.unsplash.com/photo-1548013759-dbf491716275?auto=format&fit=crop&w=1400&q=75',
  alt: 'Cars and a yellow tricycle in traffic on a Lagos road',
  credit: {
    name: 'Ayoola Salako',
    url: 'https://unsplash.com/photos/vehicles-on-road-during-daytime-fjefNIs0230',
  },
}

const person = (
  id: string,
  username: string,
  displayName: string,
  location: string,
  bio: string,
  joinedAt: string,
): User => ({
  id,
  username,
  displayName,
  location,
  bio,
  joinedAt,
  avatar: null,
  cover: null,
  isSample: true,
})

const sampleUsers = (): User[] => [
  {
    ...person(
      DEMO_USER_ID,
      'adaeze',
      'Adaeze Okafor',
      'Yaba, Lagos',
      'Community advocate. I share what my neighbours need to know.',
      '2024-03-12T09:00:00.000Z',
    ),
    cover: LAGOS_PHOTO,
  },
  person('sample-chinedu', 'chinedu', 'Chinedu Obi', 'Ikeja, Lagos', 'Daily commuter. Roads and buses.', '2024-05-02T09:00:00.000Z'),
  person('sample-tunde', 'tunde_a', 'Tunde Adebayo', 'Surulere, Lagos', 'Electrician. Ask me about outages.', '2024-06-18T09:00:00.000Z'),
  person('sample-chioma', 'chioma', 'Chioma Eze', 'Lekki, Lagos', 'Teacher and volunteer.', '2024-08-07T09:00:00.000Z'),
  person('sample-lola', 'lolamartins', 'Lola Martins', 'Bodija, Ibadan, Oyo', 'Watching the weather so you do not have to.', '2025-01-21T09:00:00.000Z'),
  person('sample-ibrahim', 'ibrahim_m', 'Ibrahim Musa', 'Wuse, FCT Abuja', 'Residents’ association secretary.', '2025-04-03T09:00:00.000Z'),
]

type PostSeed = [
  author: string,
  ageMs: number,
  category: CategoryId,
  location: string | null,
  headline: string,
  body: string,
  media?: MediaRef,
]

const POSTS: PostSeed[] = [
  ['chinedu', 12 * MINUTE, 'traffic', 'Ikeja, Lagos', 'Heavy traffic around Allen Avenue', 'Expect delays this morning. Traffic is slow in both directions near the junction. Use another route if you can.', LAGOS_PHOTO],
  ['tunde', 55 * MINUTE, 'power', 'Surulere, Lagos', 'Light is out on our side of Adeniran Ogunsanya', 'Power has been off since early morning. Charge what you can when it returns, and please report to your DisCo with your meter number.'],
  ['lola', 3 * HOUR, 'weather', 'Bodija, Ibadan, Oyo', 'Heavy rain expected this evening', 'The clouds are building up. Clear the gutter in front of your house and avoid parking in low areas.'],
  ['chioma', 5 * HOUR, 'notice', 'Lekki, Lagos', 'Free reading club on Saturday', 'Volunteers are running a reading hour for primary school children at the community hall, 10am to 12 noon. Bring a book to share.'],
  ['adaeze', 8 * HOUR, 'notice', 'Yaba, Lagos', 'Street clean-up this weekend', 'We are meeting at 7am by the bus stop. Gloves and bags are welcome. Even one hour helps.'],
  ['ibrahim', 20 * HOUR, 'safety', 'Wuse, FCT Abuja', 'Streetlights are off on our close', 'Three poles have been dark for a few nights. Walk with someone after dark and use a torch. I have written to the area office.'],
  ['chinedu', DAY + 2 * HOUR, 'traffic', 'Maryland, Lagos', 'Road repairs have narrowed one lane', 'Workers are on the outer lane. Slow down as you approach and allow extra time.'],
  ['tunde', 2 * DAY, 'power', 'Surulere, Lagos', 'Water supply paused for pipe repairs', 'Our compound will be without piped water for most of the day. Store what you need the night before.'],
  ['adaeze', 3 * DAY, 'other', 'Yaba, Lagos', 'Found: a small bunch of keys', 'Picked up near the pharmacy. Describe the key ring in a comment and I will tell you where to collect them.'],
  ['lola', 5 * DAY, 'weather', null, 'Harmattan is close', 'Mornings are getting hazy. Keep drinking water, and drivers, use your lights when it is dusty.'],
]

function sampleStories(now: number): Story[] {
  const story = (
    n: number,
    author: string,
    ageMs: number,
    category: CategoryId,
    location: string | null,
    text: string,
    media: MediaRef | null = null,
  ): Story => ({
    id: `sample-story-${n}-${now}`,
    authorId: `sample-${author}`,
    text,
    category,
    location,
    media,
    createdAt: new Date(now - ageMs).toISOString(),
    expiresAt: new Date(now - ageMs + STORY_LIFETIME_MS).toISOString(),
  })

  return [
    story(1, 'chinedu', 2 * HOUR, 'traffic', 'Ikeja, Lagos', 'Slow movement this morning. Leave early.', LAGOS_PHOTO),
    story(2, 'chinedu', HOUR, 'traffic', 'Maryland, Lagos', 'One lane open near the repairs.'),
    story(3, 'tunde', 3 * HOUR, 'power', 'Surulere, Lagos', 'Still no light here. Anyone nearby with power?'),
    story(4, 'chioma', 4 * HOUR, 'notice', 'Lekki, Lagos', 'Chairs are set for Saturday’s reading club.'),
    story(5, 'lola', 5 * HOUR, 'weather', 'Bodija, Ibadan, Oyo', 'Dark clouds over Bodija. Take an umbrella.'),
  ]
}

export function createSeed(now: number): Database {
  const at = (ageMs: number) => new Date(now - ageMs).toISOString()

  const posts: Post[] = POSTS.map(
    ([author, ageMs, category, location, headline, body, media], index) => ({
      id: `sample-post-${index + 1}`,
      authorId: `sample-${author}`,
      category,
      location,
      headline,
      body,
      media: media ?? null,
      createdAt: at(ageMs),
      editedAt: null,
    }),
  )

  /** [post number, person, minutes after the post] */
  const reaction = ([post, who, after]: [number, string, number]) => {
    const created = new Date(posts[post - 1]!.createdAt).getTime() + after * MINUTE
    return {
      userId: `sample-${who}`,
      postId: `sample-post-${post}`,
      createdAt: new Date(Math.min(created, now)).toISOString(),
    }
  }

  const likes = (
    [
      [1, 'adaeze', 3], [1, 'tunde', 4], [1, 'chioma', 6], [1, 'ibrahim', 9],
      [2, 'chinedu', 10], [2, 'adaeze', 20],
      [3, 'adaeze', 25], [3, 'chioma', 40], [3, 'tunde', 70],
      [4, 'adaeze', 30], [4, 'lola', 90],
      [5, 'chioma', 15], [5, 'tunde', 40], [5, 'chinedu', 120],
      [6, 'adaeze', 100], [7, 'tunde', 80], [8, 'chioma', 200],
      [9, 'lola', 50], [10, 'ibrahim', 300],
    ] as Array<[number, string, number]>
  ).map(reaction)

  const reposts = (
    [
      [1, 'tunde', 8], [3, 'adaeze', 45], [5, 'chioma', 30], [6, 'chinedu', 200],
    ] as Array<[number, string, number]>
  ).map(reaction)

  const bookmarks = (
    [
      [1, 'adaeze', 5], [4, 'adaeze', 35], [7, 'adaeze', 90],
    ] as Array<[number, string, number]>
  ).map(reaction)

  const comments = (
    [
      [1, 'tunde', 7, 'Thanks for the heads up. I will go round through the back streets.'],
      [1, 'adaeze', 10, 'Is it any better towards Opebi?'],
      [2, 'adaeze', 30, 'Same here two streets away.'],
      [3, 'chioma', 55, 'Moving my washing inside now.'],
      [4, 'adaeze', 60, 'Can older children help as readers?'],
      [5, 'chioma', 20, 'I will bring extra bags.'],
      [5, 'chinedu', 130, 'Count me in from 8am.'],
      [9, 'lola', 75, 'Kind of you to post this.'],
    ] as Array<[number, string, number, string]>
  ).map(([post, who, after, body], index) => {
    const { userId, postId, createdAt } = reaction([post, who, after])
    return { id: `sample-comment-${index + 1}`, postId, authorId: userId, body, createdAt }
  })

  const users = sampleUsers()

  return {
    version: 1,
    users,
    accounts: [{ userId: DEMO_USER_ID, email: DEMO_EMAIL, password: null }],
    session: null,
    posts,
    likes,
    bookmarks,
    reposts,
    comments,
    stories: sampleStories(now),
    storyViews: [],
    reports: [],
    settings: { [DEMO_USER_ID]: { ...defaultSettings(), defaultLocation: 'Yaba, Lagos' } },
    notificationsReadAt: { [DEMO_USER_ID]: at(DAY) },
  }
}

/**
 * Stories vanish after 24 hours. Once every sample story has gone, put a fresh
 * set in so the story screens can still be tried. Real stories are never renewed.
 */
export function renewSampleStories(db: Database, now: number): boolean {
  const samples = db.stories.filter((s) => s.id.startsWith('sample-story-'))
  if (samples.some((s) => new Date(s.expiresAt).getTime() > now)) return false

  const people = new Set(db.users.map((u) => u.id))
  db.stories = [
    ...db.stories.filter((s) => !s.id.startsWith('sample-story-')),
    ...sampleStories(now).filter((s) => people.has(s.authorId)),
  ]
  return true
}
