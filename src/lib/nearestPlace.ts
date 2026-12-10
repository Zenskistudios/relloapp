import { ALL_LOCATIONS } from './locations'

/**
 * Where each place on the list is, roughly. A phone's position is matched to the
 * closest one here and only the place name is kept. The exact position is used
 * once, in the browser, and never saved or sent anywhere.
 */
const COORDINATES: Record<string, readonly [number, number]> = {
  'Agege, Lagos': [6.618, 3.321],
  'Ajah, Lagos': [6.4698, 3.5852],
  'Alimosho, Lagos': [6.6, 3.25],
  'Apapa, Lagos': [6.4489, 3.3594],
  'Badagry, Lagos': [6.4156, 2.8876],
  'Epe, Lagos': [6.5841, 3.9833],
  'Festac, Lagos': [6.4667, 3.2833],
  'Gbagada, Lagos': [6.555, 3.39],
  'Ikeja, Lagos': [6.6018, 3.3515],
  'Ikorodu, Lagos': [6.6194, 3.5105],
  'Ikoyi, Lagos': [6.4541, 3.4316],
  'Lagos Island, Lagos': [6.4549, 3.3946],
  'Lekki, Lagos': [6.4478, 3.4723],
  'Maryland, Lagos': [6.5667, 3.3667],
  'Mushin, Lagos': [6.5355, 3.3553],
  'Ojota, Lagos': [6.5833, 3.3833],
  'Oshodi, Lagos': [6.557, 3.349],
  'Surulere, Lagos': [6.501, 3.358],
  'Victoria Island, Lagos': [6.4281, 3.4219],
  'Yaba, Lagos': [6.5095, 3.3711],
  'Garki, FCT Abuja': [9.03, 7.49],
  'Gwarinpa, FCT Abuja': [9.11, 7.4],
  'Kubwa, FCT Abuja': [9.15, 7.33],
  'Maitama, FCT Abuja': [9.0833, 7.5],
  'Nyanya, FCT Abuja': [9.0167, 7.5833],
  'Wuse, FCT Abuja': [9.0667, 7.4667],
  'Aba, Abia': [5.1066, 7.3667],
  'Umuahia, Abia': [5.532, 7.486],
  'Yola, Adamawa': [9.2035, 12.4954],
  'Uyo, Akwa Ibom': [5.0377, 7.9128],
  'Awka, Anambra': [6.21, 7.07],
  'Nnewi, Anambra': [6.01, 6.91],
  'Onitsha, Anambra': [6.1498, 6.7857],
  'Bauchi, Bauchi': [10.3158, 9.8442],
  'Yenagoa, Bayelsa': [4.9267, 6.2676],
  'Makurdi, Benue': [7.7337, 8.5214],
  'Maiduguri, Borno': [11.8333, 13.15],
  'Calabar, Cross River': [4.9517, 8.322],
  'Asaba, Delta': [6.1986, 6.7337],
  'Warri, Delta': [5.5167, 5.75],
  'Abakaliki, Ebonyi': [6.3249, 8.1137],
  'Benin City, Edo': [6.335, 5.6037],
  'Ado-Ekiti, Ekiti': [7.6211, 5.221],
  'Enugu, Enugu': [6.4584, 7.5464],
  'Nsukka, Enugu': [6.8567, 7.3958],
  'Gombe, Gombe': [10.2897, 11.1673],
  'Owerri, Imo': [5.4836, 7.0333],
  'Dutse, Jigawa': [11.7561, 9.3388],
  'Kaduna, Kaduna': [10.5105, 7.4165],
  'Zaria, Kaduna': [11.0855, 7.7199],
  'Kano, Kano': [12.0022, 8.592],
  'Katsina, Katsina': [12.9908, 7.6018],
  'Birnin Kebbi, Kebbi': [12.4539, 4.1975],
  'Lokoja, Kogi': [7.8023, 6.7333],
  'Ilorin, Kwara': [8.4966, 4.5421],
  'Lafia, Nasarawa': [8.4939, 8.5153],
  'Minna, Niger': [9.6139, 6.5569],
  'Abeokuta, Ogun': [7.1475, 3.3619],
  'Ijebu-Ode, Ogun': [6.82, 3.92],
  'Sango-Ota, Ogun': [6.6836, 3.2315],
  'Akure, Ondo': [7.2571, 5.2058],
  'Ile-Ife, Osun': [7.4905, 4.5521],
  'Osogbo, Osun': [7.7827, 4.5418],
  'Bodija, Ibadan, Oyo': [7.43, 3.906],
  'Challenge, Ibadan, Oyo': [7.355, 3.88],
  'Ogbomoso, Oyo': [8.1337, 4.2401],
  'Jos, Plateau': [9.8965, 8.8583],
  'Port Harcourt, Rivers': [4.8156, 7.0498],
  'Obio-Akpor, Rivers': [4.86, 7.01],
  'Sokoto, Sokoto': [13.0059, 5.2476],
  'Jalingo, Taraba': [8.893, 11.359],
  'Damaturu, Yobe': [11.747, 11.9608],
  'Gusau, Zamfara': [12.1704, 6.6641],
}

/** Further than this from every place on the list, and we do not guess. */
export const MAX_KM = 45

const km = (aLat: number, aLng: number, bLat: number, bLng: number) => {
  const rad = Math.PI / 180
  const dLat = (bLat - aLat) * rad
  const dLng = (bLng - aLng) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(dLng / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}

/** The closest listed place, such as "Ikeja, Lagos", or null when none is near. */
export function nearestPlace(lat: number, lng: number): string | null {
  let best: string | null = null
  let bestKm = Infinity
  for (const place of ALL_LOCATIONS) {
    const at = COORDINATES[place]
    if (!at) continue
    const d = km(lat, lng, at[0], at[1])
    if (d < bestKm) {
      best = place
      bestKm = d
    }
  }
  return bestKm <= MAX_KM ? best : null
}

export const hasCoordinates = (place: string) => place in COORDINATES
