/** Files live in public/assets/<folder>/. Change a name here to swap art; null shows the fallback. */
const file = (folder: string, name: string | null) =>
  name ? `${import.meta.env.BASE_URL}assets/${folder ? `${folder}/` : ''}${name}` : null;

export const assets = {
  icon: file('', 'icon.png'),
  backgrounds: {
    sanctuary: file('backgrounds', 'sanctuary.webm'), // video or image
    sanctuaryPoster: file('backgrounds', 'sanctuary-poster.webp'), // still, for reduced motion
    blank: file('backgrounds', 'blank.webp'),
    sidebar: file('backgrounds', 'sidebar.webp'),
    libraryTop: file('backgrounds', 'library-top.webp'),
    libraryMiddle: file('backgrounds', 'library-middle.webp'), // repeats once per extra shelf
    libraryBottom: file('backgrounds', 'library-bottom.webp'),
    dnd: file('backgrounds', null),
  },
  // To add a pose, add its video here.
  // To add a pose: add its clip and still here, then choose it in Gabriel.tsx.
  gabriel: {
    idle: { clip: file('gabriel', 'idle.webm'), still: file('gabriel', 'idle.webp') },
    sleeping: { clip: file('gabriel', 'sleeping.webm'), still: file('gabriel', 'sleeping.webp') },
    pets: { clip: file('gabriel', 'pets.webm'), still: file('gabriel', 'pets.webp') }, // also task rewards
  },
  eyes: { whites: file('gabriel', 'eye-whites.webp')!, left: file('gabriel', 'pupil-left.webp')!, right: file('gabriel', 'pupil-right.webp')! },
  sounds: { purr: file('gabriel', 'purr.mp3')!, trill: file('gabriel', 'trill.mp3')! },
};

/** Measurements on the 3840 x 2160 artwork. */
export const gabrielRig = {
  paws: { x: 40.5, y: 70 }, // squash anchor, in percent
  pupils: [{ x: 1437, y: 848, size: 57 }, { x: 1560, y: 852, size: 60 }],
  travel: { x: 34, y: 36 }, // how far a pupil may move from rest
  reach: { x: 80, y: 200 }, // pointer distance for a full turn; small x lets him go cross-eyed
  sleepFrom: 22, wakeAt: 7, sleepLoopFrom: 4.8, // hours, hours, seconds into the sleeping clip
};

export type GabrielPose = keyof typeof assets.gabriel;
export const isVideo = (url: string) => /\.(webm|mp4)$/i.test(url);
export const cssImage = (url: string | null) => (url ? `url("${url}")` : 'none');
