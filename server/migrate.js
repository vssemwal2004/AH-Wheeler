// Brings an existing database up to the current content model on every start:
//  · sections, fields and image slots added to the schema get their defaults
//  · the list of extra History chapters is created (empty) if it is missing
// Nothing the admin wrote is changed or removed.

import { update } from './store.js';
import { defaultContent, DEFAULT_CHAPTERS } from '../shared/schema.js';
import { makeImporter } from './seed.js';

export async function migrate() {
  await update(async (db) => {
    const importImage = makeImporter(db);
    const importAll = (v, section) => (Array.isArray(v) ? Promise.all(v.map((i) => importImage(i, section))) : importImage(v, section));

    for (const [id, d] of Object.entries(defaultContent())) {
      const c = (db.content[id] ||= { fields: {}, images: {} });
      for (const [k, v] of Object.entries(d.fields)) if (!(k in c.fields)) c.fields[k] = v;
      for (const [k, v] of Object.entries(d.images)) if (!(k in c.images)) c.images[k] = await importAll(v, id);
    }

    // Hero lines that described an older design: replaced only if they were never edited.
    const hero = db.content['home.hero']?.fields;
    const heroDefaults = defaultContent()['home.hero'].fields;
    if ([
      'Every platform had a glass almirah with a book waiting inside. Open the doors and pick one for the journey.',
      'Every platform had a glass almirah. Open its doors and a century and a half of the journey comes out.',
      'Every platform had a Wheeler stall. Open its glass windows and a century and a half of the journey comes out.',
      'Every platform had a Wheeler stall. Step inside, and a century and a half of the journey comes out.',
    ].includes(hero?.sub)) hero.sub = heroDefaults.sub;
    if (['Scroll to open the almirah', 'Scroll to step inside the stall'].includes(hero?.cue)) hero.cue = heroDefaults.cue;

    // The landmark light boxes first shipped as drawn illustrations (images/places/*.svg);
    // each one still in place is swapped for the photograph of the same landmark.
    const places = db.content['home.hero']?.images?.places;
    if (Array.isArray(places)) {
      const photos = defaultContent()['home.hero'].images.places;
      for (const [i, item] of places.entries()) {
        const source = db.media.find((m) => m.id === item?.mediaId)?.source || item?.src || '';
        if (!/^images\/places\/.+\.svg$/.test(source)) continue;
        const photo = photos.find((p) => p.src === source.replace(/\.svg$/, '.jpg'));
        if (photo) places[i] = await importImage(photo, 'home.hero');
      }
      // The band became a strip that runs round the stall: a list that is still exactly the
      // first five built-in landmarks gets the rest of the built-in places after them.
      const source = (item) => db.media.find((m) => m.id === item?.mediaId)?.source || item?.src || '';
      const first = photos.slice(0, 5).map((p) => p.src);
      if (places.length === 5 && places.every((item, i) => source(item) === first[i])) {
        for (const p of photos.slice(5)) places.push(await importImage(p, 'home.hero'));
      }
    }

    if (!Array.isArray(db.chapters)) db.chapters = structuredClone(DEFAULT_CHAPTERS);
  });
}
