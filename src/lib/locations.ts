/** Places a post can be tagged with, grouped by state. Nigeria first. */
export const LOCATION_GROUPS: ReadonlyArray<{ state: string; places: readonly string[] }> = [
  {
    state: 'Lagos',
    places: [
      'Agege', 'Ajah', 'Alimosho', 'Apapa', 'Badagry', 'Epe', 'Festac', 'Gbagada', 'Ikeja',
      'Ikorodu', 'Ikoyi', 'Lagos Island', 'Lekki', 'Maryland', 'Mushin', 'Ojota', 'Oshodi',
      'Surulere', 'Victoria Island', 'Yaba',
    ],
  },
  { state: 'FCT Abuja', places: ['Garki', 'Gwarinpa', 'Kubwa', 'Maitama', 'Nyanya', 'Wuse'] },
  { state: 'Abia', places: ['Aba', 'Umuahia'] },
  { state: 'Adamawa', places: ['Yola'] },
  { state: 'Akwa Ibom', places: ['Uyo'] },
  { state: 'Anambra', places: ['Awka', 'Nnewi', 'Onitsha'] },
  { state: 'Bauchi', places: ['Bauchi'] },
  { state: 'Bayelsa', places: ['Yenagoa'] },
  { state: 'Benue', places: ['Makurdi'] },
  { state: 'Borno', places: ['Maiduguri'] },
  { state: 'Cross River', places: ['Calabar'] },
  { state: 'Delta', places: ['Asaba', 'Warri'] },
  { state: 'Ebonyi', places: ['Abakaliki'] },
  { state: 'Edo', places: ['Benin City'] },
  { state: 'Ekiti', places: ['Ado-Ekiti'] },
  { state: 'Enugu', places: ['Enugu', 'Nsukka'] },
  { state: 'Gombe', places: ['Gombe'] },
  { state: 'Imo', places: ['Owerri'] },
  { state: 'Jigawa', places: ['Dutse'] },
  { state: 'Kaduna', places: ['Kaduna', 'Zaria'] },
  { state: 'Kano', places: ['Kano'] },
  { state: 'Katsina', places: ['Katsina'] },
  { state: 'Kebbi', places: ['Birnin Kebbi'] },
  { state: 'Kogi', places: ['Lokoja'] },
  { state: 'Kwara', places: ['Ilorin'] },
  { state: 'Nasarawa', places: ['Lafia'] },
  { state: 'Niger', places: ['Minna'] },
  { state: 'Ogun', places: ['Abeokuta', 'Ijebu-Ode', 'Sango-Ota'] },
  { state: 'Ondo', places: ['Akure'] },
  { state: 'Osun', places: ['Ile-Ife', 'Osogbo'] },
  { state: 'Oyo', places: ['Bodija, Ibadan', 'Challenge, Ibadan', 'Ogbomoso'] },
  { state: 'Plateau', places: ['Jos'] },
  { state: 'Rivers', places: ['Port Harcourt', 'Obio-Akpor'] },
  { state: 'Sokoto', places: ['Sokoto'] },
  { state: 'Taraba', places: ['Jalingo'] },
  { state: 'Yobe', places: ['Damaturu'] },
  { state: 'Zamfara', places: ['Gusau'] },
]

/** The stored form of a place, for example "Ikeja, Lagos". */
export const locationValue = (place: string, state: string) => `${place}, ${state}`

export const ALL_LOCATIONS: readonly string[] = LOCATION_GROUPS.flatMap(({ state, places }) =>
  places.map((place) => locationValue(place, state)),
)

const known = new Set(ALL_LOCATIONS)
export const isKnownLocation = (value: string) => known.has(value)

/** "Ikeja, Lagos" -> "Ikeja", for tight spaces. */
export const shortLocation = (value: string) => value.split(',')[0] ?? value
