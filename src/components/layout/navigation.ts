import {
  Bell,
  Bookmark,
  Users,
  CirclePlus,
  CircleDashed,
  Activity,
  House,
  Radio,
  Search,
  Settings,
  User,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  href: string
  label: string
  icon: LucideIcon
  /** Which addresses light this item up. `shown` is the profile being looked at. */
  match: (pathname: string, username: string | null, shown: string | null) => boolean
}

const under = (base: string) => (pathname: string) =>
  pathname === base || pathname.startsWith(`${base}/`)

const home: NavItem = { href: '/home', label: 'Home', icon: House, match: under('/home') }
const explore: NavItem = { href: '/explore', label: 'Explore', icon: Search, match: under('/explore') }
const create: NavItem = { href: '/create', label: 'Create', icon: CirclePlus, match: under('/create') }
const stories: NavItem = { href: '/stories', label: 'Stories', icon: CircleDashed, match: under('/stories') }
const profile: NavItem = {
  href: '/profile',
  label: 'Profile',
  icon: User,
  match: (pathname, username, shown) =>
    pathname === '/profile' || (pathname === '/u' && username !== null && shown === username),
}

const live: NavItem = { href: '/trends', label: 'Live now', icon: Activity, match: under('/trends') }
const radio: NavItem = { href: '/radio', label: 'Radio', icon: Radio, match: under('/radio') }

export const BOTTOM_NAV: NavItem[] = [home, explore, create, stories, profile]

export const SIDEBAR_NAV: NavItem[] = [
  home,
  explore,
  { href: '/communities', label: 'Communities', icon: Users, match: (p) => p === '/communities' || p === '/community' },
  live,
  radio,
  stories,
  { href: '/bookmarks', label: 'Bookmarks', icon: Bookmark, match: under('/bookmarks') },
  { href: '/notifications', label: 'Notifications', icon: Bell, match: under('/notifications') },
  profile,
  { href: '/settings', label: 'Settings', icon: Settings, match: under('/settings') },
]
