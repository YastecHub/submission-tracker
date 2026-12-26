/**
 * Headshots that ship with the app (public/headshots, 480px WebP): name to file.
 * Each also has the person cut out of their background in public/headshots/cutout, for the winner cards.
 * One added on the awards admin page is used instead of these.
 */
const HEADSHOTS: Record<string, string> = {
  'Boluwatife Oreoluwa Shaibu': '8165f0e2eecf',
  'Tabitha Toluwalase Ogundele': '2c0eaa0d1af4',
  'Musbaudeen Roqeeb Abiola': 'bad46bf5ac9f',
  'Amarachukwu Oluomachukwu Emeadi': 'f8a86d742d70',
  'Mubarak Olasunkanmi Sanni': 'd46ad84339d7',
  'Uchechukwu Patrick Nsofor': '0dbde375cfcb',
  'Ayomide Malik Amisu': '0064332037f2',
  'Chijindu Emmanuel Asogwa': 'c810cf1a6e5d',
  'Oluwaseyi Esele Babatope': '28e29e64da1b',
  'Adejuwon Emmanuel Ayomidimeji': 'f2506d242dec',
  'Ayomide Amisu': '0064332037f2',
  'Uchechukwu Nsofor': '0dbde375cfcb',
  'Yasir Oladimeji Oyebo': '0f3a190106cb',
  'Jessica Chiamaka Onuegbu': '7274eb76395b',
  'Abdulateef Oluwadamilare Oyedeji': '6dab50f0f4a4',
  'Esther Anuoluwapo Anifowose': '11a41d92bfa7',
  'Esther Anifowose': '11a41d92bfa7',
  'Khaleed Opeyemi Atunse': '28b4d59772c2',
  'Khaleed Atunse': '28b4d59772c2',
  'Daniel Dolapo Adegbite': '8a724886a41b',
  'Daniel Adegbite': '8a724886a41b',
  'Esther Owagoyi Silas-Alapa': '4813fcd634e8',
  'Esther Silas-Alapa': '4813fcd634e8',
  'Ademola Fogofoluwa Glory': '30c328b9deae',
  'Favour Tinuola Odeleye': '8d22d7aaa5d4',
  'Manuella Anu-Adedipupo Odimayo': '84a10b8083f7',
  'Osinubi Kehinde Paul': 'fa9415ace502',
};

/** The same whatever order the names are written in. */
const nameKey = (name: string) => name.toLowerCase().split(/[^\p{L}\p{N}'-]+/u).filter(Boolean).sort().join(' ');

const FILES = new Map(Object.entries(HEADSHOTS).map(([name, file]) => [nameKey(name), `/headshots/${file}.webp`]));

/** The picture to show for a finalist; null means the cartoon avatar. */
export function headshotFor(person: { name: string; photoUrl?: string | null }): string | null {
  return person.photoUrl || (FILES.get(nameKey(person.name)) ?? null);
}

/** The person without their background, for the winner cards. Null for a photo added on the admin page. */
export function cutoutFor(person: { name: string; photoUrl?: string | null }): string | null {
  return person.photoUrl ? null : headshotFor(person)?.replace('/headshots/', '/headshots/cutout/') ?? null;
}
