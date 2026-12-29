// Fixed dates, as MM-DD in Rome time. Easter moves and is computed below.
const occasions: Record<string, string> = {
  '01-01': 'New Year',
  '01-06': 'Epiphany in Italy (La Befana)',
  '02-14': 'Valentine\'s Day',
  '03-14': 'Pi Day',
  '03-21': 'World Poetry Day',
  '03-22': 'World Water Day',
  '04-15': 'World Art Day',
  '04-21': 'World Creativity and Innovation Day',
  '04-22': 'Earth Day',
  '05-16': 'International Day of Light',
  '05-20': 'World Bee Day',
  '06-05': 'World Environment Day',
  '06-08': 'World Oceans Day',
  '07-20': 'International Moon Day',
  '08-10': 'Night of the shooting stars',
  '08-15': 'Ferragosto',
  '09-21': 'International Day of Peace',
  '10-04': 'World Space Week opening day',
  '10-31': 'Halloween',
  '11-10': 'World Science Day for Peace and Development',
  '12-08': 'Immaculate Conception in Italy',
  '12-11': 'International Mountain Day',
  '12-24': 'Christmas Eve',
  '12-25': 'Christmas',
  '12-26': 'Santo Stefano in Italy',
  '12-31': 'New Year\'s Eve',
}

/** Subjects for ordinary days, and for occasions without their own below. */
const worlds = [
  'deep space and planetary rings',
  'an alpine landscape',
  'underwater coral forests',
  'a floating city',
  'a desert observatory',
  'a storm at sea',
  'a nocturnal garden',
  'a canyon with a turquoise river',
  'volcanic islands',
  'a village in the hills',
  'a lighthouse on a rocky coast',
  'a terraced vineyard',
  'a harbour with fishing boats',
  'an old library with tall windows',
  'a glasshouse in the rain',
  'a waterfall in a forest',
  'a desert planet with giant dunes and two suns',
  'a spaceport carved into red cliffs',
  'an alien valley under a ringed planet',
  'a base on the edge of a moon crater',
  'an old starship half buried in the sand',
  'a space station above a blue planet',
  'a small outpost on an ice planet',
  'a market town on a distant planet',
  'a colossal golden tree above a ruined kingdom',
  'a fortress on a cliff above a sea of clouds',
  'a gigantic ice wall at the edge of the known land',
  'ruins of giant statues in a misty valley',
  'a citadel carved into a mountain',
]

const occasionWorlds: Record<string, string[]> = {
  'Epiphany in Italy (La Befana)': ['La Befana over the rooftops of an Italian town at dawn'],
  'Earth Day': ['a riverbank in blossom with a single wild bird', 'an ancient tree sheltering woodland animals'],
  'World Bee Day': ['a wildflower meadow full of honeybees'],
  'World Oceans Day': ['underwater coral forests', 'a storm at sea'],
  'International Moon Day': ['an observatory beneath a rising moon', 'a lunar landscape'],
  'Night of the shooting stars': ['a lone tent in the mountains under a meteor shower', 'a quiet beach under a meteor shower'],
  'Halloween': ['a carved pumpkin and a black cat among autumn leaves', 'a crooked house on a hill lit by pumpkins'],
  'Christmas': [
    'an Italian village on a snowy Christmas night',
    'a Christmas market in a mountain valley',
    'a coastal Italian town decorated for Christmas',
  ],
}

export const media = [
  'oil painting with broad broken brushwork',
  'transparent watercolor painting on cold pressed paper',
  'opaque gouache painting in layered planes',
  'egg tempera painting with fine detail',
  'atmospheric ink wash painting',
  'acrylic painting with expressive palette knife texture',
]

/** Few colours each. Left alone, the painter always goes back to blue shadows and an orange sunset. */
const palettes = [
  'deep black, copper and pale blue',
  'bone white, soot black and a single vermilion red',
  'moss green, ochre and cream',
  'midnight blue, silver and lemon yellow',
  'terracotta, sage green and chalk white',
  'burgundy, dusty pink and near black',
  'turquoise, sand and rust red',
  'violet grey, mustard and ivory',
  'emerald, black and old gold',
  'pearl grey, coral and dark teal',
]

const views = [
  'from slightly below, the subject against the sky',
  'in profile, moving across the picture',
  'from high above, with the land spread out under the subject',
  'frontal and symmetrical, like an altarpiece',
  'framed by a dark opening in the foreground',
  'the subject rising on a strong diagonal',
  'the subject alone and bright in a great open space',
]

/** Gregorian Easter, with the Meeus/Jones/Butcher algorithm and its usual letters. */
function easterSunday(year: number) {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - Math.floor(b / 4) - g + 15) % 30
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const n = h + l - 7 * m + 114
  return Date.UTC(year, Math.floor(n / 31) - 1, n % 31 + 1)
}

function holidayOn(date: string) {
  const daysFromEaster = (Date.parse(date) - easterSunday(Number(date.slice(0, 4)))) / 86_400_000
  if (daysFromEaster === 0) return 'Easter'
  if (daysFromEaster === 1) return 'Easter Monday (Pasquetta)'
  return occasions[date.slice(5)] ?? null
}

function seasonOn(date: string) {
  const month = Number(date.slice(5, 7))
  return ['winter', 'spring', 'summer', 'autumn'][Math.floor((month % 12) / 3)]!
}

/** The real moon that night, from the length of a lunar month and a known new moon. */
function moonOn(date: string) {
  const newMoon = Date.UTC(2000, 0, 6, 18, 14)
  const age = ((Date.parse(date + 'T21:00Z') - newMoon) / 86_400_000) % 29.530588
  const phases = [
    'new moon, not visible', 'waxing crescent', 'first quarter', 'waxing gibbous',
    'full moon', 'waning gibbous', 'last quarter', 'waning crescent',
  ]
  return phases[Math.round(age / 29.530588 * 8) % 8]!
}

/** Up to `count` random items, avoiding recent ones but never more than half of the list. */
export function pickFresh(items: string[], recent: (string | null | undefined)[], count: number, random = Math.random) {
  const avoid = recent.slice(0, Math.floor(items.length / 2))
  const fresh = items.filter(item => !avoid.includes(item))
  const picked: string[] = []
  while (picked.length < count && fresh.length) {
    picked.push(...fresh.splice(Math.floor(random() * fresh.length), 1))
  }
  return picked
}

export type Scene = ReturnType<typeof chooseScene>

/** How many places the art director can choose from. */
const PROPOSED_WORLDS = 3

/** What to paint on `date` (YYYY-MM-DD). `recent` holds the last scenes, newest first. */
export function chooseScene(
  date: string,
  recent: { world: string, medium: string, palette?: string | null, view?: string }[] = [],
  random = Math.random,
) {
  const holiday = holidayOn(date)
  const subjects = (holiday && occasionWorlds[holiday]) || worlds
  return {
    season: seasonOn(date),
    moon: moonOn(date),
    holiday,
    medium: pickFresh(media, recent.map(scene => scene.medium), 1, random)[0]!,
    // A holiday has its own colours.
    palette: holiday ? null : pickFresh(palettes, recent.map(scene => scene.palette), 1, random)[0]!,
    view: pickFresh(views, recent.map(scene => scene.view), 1, random)[0]!,
    worlds: pickFresh(subjects, recent.map(scene => scene.world), PROPOSED_WORLDS, random),
  }
}
