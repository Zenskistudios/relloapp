import { useSyncExternalStore } from 'react'

/** The languages a person can pick. English is the default and the fallback. */
export const LANGUAGES = [
  { id: 'en', name: 'English', tag: 'en-NG' },
  { id: 'pcm', name: 'Naijá Pidgin', tag: 'pcm' },
  { id: 'yo', name: 'Yorùbá', tag: 'yo' },
  { id: 'ha', name: 'Hausa', tag: 'ha' },
  { id: 'ig', name: 'Igbo', tag: 'ig' },
] as const

export type LanguageId = (typeof LANGUAGES)[number]['id']
type Translated = Exclude<LanguageId, 'en'>

// Each row: the English text the app already uses, then Pidgin, Yorùbá, Hausa, Igbo.
// A missing or empty cell falls back to English, so the app never shows a blank.
// Longer texts (privacy policy, terms, help) stay in English on purpose.
const ROWS: ReadonlyArray<readonly [string, string, string, string, string]> = [
  // Menus
  ['Home', 'Home', 'Ilé', 'Gida', 'Ụlọ'],
  ['Explore', 'Check around', 'Ṣàwárí', 'Bincika', 'Chọpụta'],
  ['Create', 'Post', 'Ṣẹ̀dá', 'Ƙirƙira', 'Mepụta'],
  ['Stories', 'Stories', 'Àwọn ìtàn', 'Labarai', 'Akụkọ'],
  ['Profile', 'Profile', 'Àkọọ́lẹ̀', 'Bayani', 'Profaịlụ'],
  ['Live now', 'Dey happen now', 'Lọ́wọ́lọ́wọ́', 'Yanzu-yanzu', 'Ugbu a'],
  ['Communities', 'Communities', 'Àwọn àdúgbò', 'Al’ummomi', 'Obodo'],
  ['My areas', 'My areas', 'Àwọn àdúgbò mi', 'Yankunana', 'Mpaghara m'],
  ['Join your area', 'Join your area', 'Darapọ̀ mọ́ àdúgbò rẹ', 'Shiga yankinku', 'Sonye na mpaghara gị'],
  ['Find more areas', 'Find more areas', 'Wá àwọn àdúgbò míì', 'Nemi ƙarin yankuna', 'Chọta mpaghara ndị ọzọ'],
  ['Join', 'Join', 'Darapọ̀', 'Shiga', 'Sonye'],
  ['Joined', 'Joined', 'O ti darapọ̀', 'An shiga', 'Ọ sonyela'],
  ['Radio', 'Radio', 'Rédíò', 'Rediyo', 'Redio'],
  ['Bookmarks', 'Wetin you save', 'Àwọn ohun tí a fipamọ́', 'Abubuwan da aka ajiye', 'Ihe ndị echekwara'],
  ['Notifications', 'Alerts', 'Àwọn ìfitónilétí', 'Sanarwa', 'Ọkwa'],
  ['Settings', 'Settings', 'Ètò', 'Saituna', 'Ntọala'],
  // Home
  ['What’s happening?', 'Wetin dey happen?', 'Kí ló ń ṣẹlẹ̀?', 'Me ke faruwa?', 'Gịnị na-eme?'],
  ['+ Create a post', '+ Make a post', '+ Ṣẹ̀dá ìfiránṣẹ́', '+ Rubuta sako', '+ Mepụta ozi'],
  ['Search posts, people and places', 'Search posts, people and places', 'Wá ìfiránṣẹ́, ènìyàn àti ibi', 'Bincika sakonni, mutane da wurare', 'Chọọ ozi, mmadụ na ebe'],
  ['Search posts, people, places...', 'Search posts, people, place...', 'Wá ìfiránṣẹ́, ènìyàn, ibi...', 'Bincika sakonni, mutane, wurare...', 'Chọọ ozi, mmadụ, ebe...'],
  ['The latest from your community, newest first.', 'The latest from your area, newest one first.', 'Tuntun jùlọ láti àdúgbò rẹ.', 'Sabbin labarai daga al’ummarku.', 'Ihe kacha ọhụrụ sitere n’obodo gị.'],
  ['Nothing here yet', 'Nothing dey here yet', 'Kò sí nǹkan níbí síbẹ̀', 'Babu komai a nan tukuna', 'Ọ dịghị ihe ebe a ugbu a'],
  ['Write the first post', 'Write the first post', 'Kọ ìfiránṣẹ́ àkọ́kọ́', 'Rubuta na farko', 'Dee ozi mbụ'],
  ['Show all posts', 'Show all posts', 'Fi gbogbo ìfiránṣẹ́ hàn', 'Nuna dukkan sakonni', 'Gosi ozi niile'],
  // Categories
  ['All', 'All', 'Gbogbo', 'Duka', 'Niile'],
  ['Safety', 'Safety', 'Ààbò', 'Tsaro', 'Nchekwa'],
  ['Traffic', 'Traffic', 'Súnkẹrẹ́ fàkẹ̀rẹ̀', 'Cunkoso', 'Ụgbọ ala'],
  ['Power', 'Light', 'Iná', 'Wuta', 'Ọkụ eletrik'],
  ['Weather', 'Weather', 'Ojú ọjọ́', 'Yanayi', 'Ihu igwe'],
  ['Notice', 'Notice', 'Ìkéde', 'Sanarwa', 'Ọkwa'],
  ['Other', 'Other', 'Mìíràn', 'Wani', 'Ndị ọzọ'],
  // Settings
  ['Account', 'Your account', 'Àkántì', 'Asusu', 'Akaụntụ'],
  ['Edit profile', 'Change your profile', 'Ṣàtúnṣe àkọọ́lẹ̀', 'Gyara bayani', 'Dezie profaịlụ'],
  ['Change password', 'Change password', 'Yí ọ̀rọ̀ aṣínà padà', 'Canza kalmar sirri', 'Gbanwee okwuntughe'],
  ['Location settings', 'Location settings', 'Ètò ibùgbé', 'Saitunan wuri', 'Ntọala ebe'],
  ['Appearance', 'How e dey look', 'Ìrísí', 'Kamanni', 'Ọdịdị'],
  ['Auto', 'Auto', 'Aládàáṣe', 'Auto', 'Auto'],
  ['Light', 'Light', 'Ìmọ́lẹ̀', 'Haske', 'Ìhè'],
  ['Dark', 'Dark', 'Òkùnkùn', 'Duhu', 'Ọchịchịrị'],
  ['Language', 'Language', 'Èdè', 'Harshe', 'Asụsụ'],
  ['Privacy & safety', 'Privacy and safety', 'Àṣírí àti ààbò', 'Sirri da tsaro', 'Nzuzo na nchekwa'],
  ['Privacy settings', 'Privacy settings', 'Ètò àṣírí', 'Saitunan sirri', 'Ntọala nzuzo'],
  ['Notification preferences', 'Alert settings', 'Ààyò ìfitónilétí', 'Zaɓin sanarwa', 'Nhọrọ ọkwa'],
  ['Report a problem', 'Report wahala', 'Ròyìn ìṣòro', 'Bayar da rahoton matsala', 'Kọọ nsogbu'],
  ['About', 'About', 'Nípa', 'Game da', 'Banyere'],
  ['Privacy policy', 'Privacy policy', 'Ìlànà àṣírí', 'Manufar sirri', 'Iwu nzuzo'],
  ['Terms of service', 'Terms of service', 'Àwọn òfin iṣẹ́', 'Sharuɗɗan amfani', 'Usoro ojiji ọrụ'],
  ['Contact', 'Contact us', 'Kàn sí wa', 'Tuntuɓi', 'Kpọtụrụ anyị'],
  ['Sign out', 'Comot', 'Jáde', 'Fita', 'Pụọ'],
  // Screens and buttons
  ['Post', 'Post', 'Ìfiránṣẹ́', 'Sako', 'Ozi'],
  ['Edit post', 'Change post', 'Ṣàtúnṣe ìfiránṣẹ́', 'Gyara sako', 'Dezie ozi'],
  ['New story', 'New story', 'Ìtàn tuntun', 'Sabon labari', 'Akụkọ ọhụrụ'],
  ['Live radio', 'Live radio', 'Rédíò tààrà', 'Rediyo kai-tsaye', 'Redio ozugbo'],
  ['Sign in', 'Log in', 'Wọlé', 'Shiga', 'Banye'],
  ['Cancel', 'Cancel', 'Fagilé', 'Soke', 'Kagbuo'],
  ['Publish', 'Post am', 'Tẹ̀jáde', 'Wallafa', 'Bipụta'],
  ['Preview', 'Check am first', 'Ṣàyẹ̀wò ṣáájú', 'Duba kafin', 'Buru ụzọ lelee'],
  ['Save', 'Save am', 'Fipamọ́', 'Ajiye', 'Chekwaa'],
  ['Delete', 'Delete am', 'Parẹ́', 'Share', 'Hichapụ'],
]

const DICTIONARIES: Record<Translated, Map<string, string>> = {
  pcm: new Map(),
  yo: new Map(),
  ha: new Map(),
  ig: new Map(),
}
for (const [english, ...others] of ROWS) {
  ;(['pcm', 'yo', 'ha', 'ig'] as const).forEach((id, index) => {
    const text = others[index]
    if (text) DICTIONARIES[id].set(english, text)
  })
}

export const isLanguage = (value: unknown): value is LanguageId =>
  LANGUAGES.some((language) => language.id === value)

/** The text in the chosen language, or the same English text when there is no translation. */
export function translate(language: LanguageId, english: string): string {
  return language === 'en' ? english : (DICTIONARIES[language].get(english) ?? english)
}

const KEY = 'rello-language'
const CHANGED = 'rello-language-change'

/** The language chosen on this device. */
export function readLanguage(): LanguageId {
  try {
    const stored = localStorage.getItem(KEY)
    return isLanguage(stored) ? stored : 'en'
  } catch {
    return 'en'
  }
}

export function saveLanguage(language: LanguageId) {
  try {
    if (language === 'en') localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, language)
  } catch {
    // A private window can refuse storage. The choice then lasts until the page closes.
  }
  window.dispatchEvent(new Event(CHANGED))
}

const subscribe = (onChange: () => void) => {
  window.addEventListener(CHANGED, onChange)
  window.addEventListener('storage', onChange)
  return () => {
    window.removeEventListener(CHANGED, onChange)
    window.removeEventListener('storage', onChange)
  }
}

export const useLanguage = () =>
  useSyncExternalStore(subscribe, readLanguage, () => 'en' as LanguageId)

/** `const t = useT()` then `t('Settings')`. */
export function useT() {
  const language = useLanguage()
  return (english: string) => translate(language, english)
}
