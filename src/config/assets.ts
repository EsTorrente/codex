/**
 * Put a file in public/assets/<folder>/ and write its full name here, e.g. 'idle.webm'.
 * null shows the placeholder. Images: png, jpg, webp, avif, svg, gif, apng.
 * Gabriel may also be a webm or mp4 video (backgrounds must be images).
 */
const file = (folder: string, name: string | null) =>
  name ? `${import.meta.env.BASE_URL}assets/${folder}/${name}` : null;

export const assets = {
  backgrounds: {
    sanctuaryDesktop: file('backgrounds', null), // sanctuary-desktop
    sanctuaryMobile: file('backgrounds', null), // sanctuary-mobile
    sidebar: file('backgrounds', null), // sidebar
    libraryTile: file('backgrounds', null), // library-tile
    dnd: file('backgrounds', null), // dnd
  },
  decorations: {
    bookPanelPlants: file('decorations', null), // book-panel-plants
  },
  gabriel: {
    idle: file('gabriel', null),
    sleeping: file('gabriel', null),
    curious: file('gabriel', null),
    pets: file('gabriel', null), // also for task completion (later milestone)
  },
};

export type GabrielPose = keyof typeof assets.gabriel;
export const cssImage = (url: string | null) => (url ? `url("${url}")` : 'none');
