import { describe, expect, it } from 'vitest'
import { ALL_LOCATIONS } from '@/lib/locations'
import { hasCoordinates, nearestPlace } from '@/lib/nearestPlace'

describe('nearestPlace', () => {
  it('knows where every place on the list is', () => {
    expect(ALL_LOCATIONS.filter((place) => !hasCoordinates(place))).toEqual([])
  })
  it('finds the closest place in Lagos', () => {
    expect(nearestPlace(6.6, 3.35)).toBe('Ikeja, Lagos')
    expect(nearestPlace(6.51, 3.37)).toBe('Yaba, Lagos')
    expect(nearestPlace(6.43, 3.42)).toBe('Victoria Island, Lagos')
  })
  it('finds places in other cities', () => {
    expect(nearestPlace(9.07, 7.47)).toBe('Wuse, FCT Abuja')
    expect(nearestPlace(12.0, 8.59)).toBe('Kano, Kano')
  })
  it('does not guess when nowhere on the list is near', () => {
    expect(nearestPlace(51.5, -0.12)).toBeNull()
    expect(nearestPlace(0, 0)).toBeNull()
  })
})

describe('stateOf', () => {
  it('finds the state at the end of a place', async () => {
    const { stateOf } = await import('@/lib/nearMe')
    expect(stateOf('Ikeja, Lagos')).toBe('Lagos')
    expect(stateOf('Bodija, Ibadan, Oyo')).toBe('Oyo')
    expect(stateOf('Wuse, FCT Abuja')).toBe('FCT Abuja')
  })
})
