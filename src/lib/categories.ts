import {
  Car,
  CloudRain,
  Ellipsis,
  Megaphone,
  ShieldAlert,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { CATEGORY_IDS, type CategoryId } from '@/data/types'

export interface Category {
  id: CategoryId
  label: string
  /** For chips and pills, where space is tight. */
  short: string
  description: string
  icon: LucideIcon
  /** Background colour class. Text on it is always ink. */
  fill: string
}

const CATEGORY_MAP: Record<CategoryId, Omit<Category, 'id'>> = {
  safety: {
    label: 'Safety / Crime',
    short: 'Safety',
    description: 'Dangers, incidents and staying safe',
    icon: ShieldAlert,
    fill: 'bg-coral',
  },
  traffic: {
    label: 'Traffic / Roads',
    short: 'Traffic',
    description: 'Delays, road works and transport',
    icon: Car,
    fill: 'bg-butter',
  },
  power: {
    label: 'Power / Water',
    short: 'Power',
    description: 'Outages, repairs and supply',
    icon: Zap,
    fill: 'bg-lavender',
  },
  weather: {
    label: 'Weather / Flood',
    short: 'Weather',
    description: 'Rain, flooding and harmattan',
    icon: CloudRain,
    fill: 'bg-sky',
  },
  notice: {
    label: 'Community Notice',
    short: 'Notice',
    description: 'Events and announcements',
    icon: Megaphone,
    fill: 'bg-leaf',
  },
  other: {
    label: 'Other',
    short: 'Other',
    description: 'Anything else worth knowing',
    icon: Ellipsis,
    fill: 'bg-sand',
  },
}

export const CATEGORIES: readonly Category[] = CATEGORY_IDS.map((id) => ({
  id,
  ...CATEGORY_MAP[id],
}))

export const categoryOf = (id: CategoryId): Category => ({ id, ...CATEGORY_MAP[id] })
