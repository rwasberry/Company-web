/* =====================================================================
   HUBBLE TELESCOPE: PHOTO SHOOTS
   One entry per bright star in the telescope view.

   name   : the label shown when you hover the star
   meta   : the small line under it (place, year, client...)
   color  : the star's tint (any CSS hex color)
   photos : image paths, relative to the HTML page (space.html / hubble.html).
            Put the files in hubble/photos/<shoot-folder>/ and list them here, e.g.
            photos: ['hubble/photos/game-day/01.jpg','hubble/photos/game-day/02.jpg']
            Leave the list empty to show placeholder frames.
   placeholders : how many placeholder frames to show while photos is empty

   Tip: export photos as .jpg or .webp around 1600px on the long side so they load fast.
   ===================================================================== */
window.RW_SHOOTS = [
  { name: 'Shoot 01', meta: '[Client · Year]', color: '#ffd9a0', photos: [], placeholders: 6 },
  { name: 'Shoot 02', meta: '[Client · Year]', color: '#a9c8ff', photos: [], placeholders: 5 },
  { name: 'Shoot 03', meta: '[Client · Year]', color: '#ffb3d1', photos: [], placeholders: 7 },
  { name: 'Shoot 04', meta: '[Client · Year]', color: '#b8ffe0', photos: [], placeholders: 4 },
  { name: 'Shoot 05', meta: '[Client · Year]', color: '#d7c2ff', photos: [], placeholders: 6 },
  { name: 'Shoot 06', meta: '[Client · Year]', color: '#ffe9b8', photos: [], placeholders: 5 }
];
