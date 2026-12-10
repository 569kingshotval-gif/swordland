/* config-images.js - the pictures of the site.

   HOW TO CHANGE A PICTURE
   1. Put the new picture in the "images" folder (a .jpg or .png, ideally under 200 KB).
   2. Write its name below, in the place where you want it.

   Each place can be a simple name:   kvk: 'images/my-new-picture.jpg'
   or a name plus options:            kvk: { file: 'images/kvk.jpg', ratio: '532 / 290', focus: 'center top' },

   file   the picture. It is the banner at the top AND the blurred background of that page.
   ratio  the shape of the banner, width / height. Make the second number smaller for a shorter banner
          (532 / 250 is shorter than 532 / 290). If you leave it out, the banner has the picture's own shape.
   focus  which part of the picture stays visible when the banner crops it: 'center', 'center top', 'center bottom'.

   buttons  the pictures used as buttons on the first page (KvK, Flamedragon, ICE, VAL, and the Swordland / Buffs Poll buttons on the VAL page). Just the file name; if a name is removed or the
            picture is missing, that button goes back to a normal text button.

   Places: default = every page without its own picture. Then you can give a picture to a page:
   home (first page), events (the VAL menu), kvk, swordland (forms and the plan), buffs.
*/
const IMAGES = {
  default: { file: 'images/kingshot.jpg', ratio: '2172 / 724' },
  kvk:     { file: 'images/kvk-page.jpg', ratio: '2292 / 448' },   // the KvK button picture without the "Open" button

  // Flamedragon Tyrant: file = banner, bg = page background (the dragon).
  flame:     { file: 'images/flame-page.jpg', bg: 'images/flame-bg.jpg', ratio: '2320 / 464' },
  flamereg:  { file: 'images/flame-reg-page.jpg', bg: 'images/flame-bg.jpg', ratio: '2320 / 464' },
  flameplan: { file: 'images/flame-plan-page.jpg', bg: 'images/flame-bg.jpg', ratio: '2320 / 464' },

  // Tools: file = banner; bg = same background as the first page.
  tools:    { file: 'images/tools-page.jpg', bg: 'images/kingshot.jpg', ratio: '2304 / 446' },
  ftest:    { file: 'images/tools-page.jpg', bg: 'images/kingshot.jpg', ratio: '2304 / 446' },
  rallycd:  { file: 'images/rallycd-page.jpg', bg: 'images/kingshot.jpg', ratio: '2304 / 446' },

  buttons: { tools: 'images/btn-tools.jpg', 'tools-rally': 'images/btn-rallycd.jpg', 'tools-test': 'images/btn-ftest.jpg', flame: 'images/btn-flame.jpg', 'flame-reg': 'images/btn-flame-reg.jpg', 'flame-plan': 'images/btn-flame-plan.jpg', 'kvk-troops': 'images/btn-kvk-troops.jpg', 'kvk-availability': 'images/btn-kvk-availability.jpg', swordland: 'images/btn-swordland.jpg', buffs: 'images/btn-buffs.jpg', schedule: 'images/btn-schedule.jpg', tri: 'images/btn-tri-2.jpg', guide: 'images/btn-guide-2.jpg', kvk: 'images/btn-kvk.jpg', ice: 'images/btn-ice.jpg', val: 'images/btn-val.jpg' },

  // home:      'images/....jpg',
  // events:    'images/....jpg',
  // swordland: 'images/....jpg',
  // buffs:     'images/....jpg',
};
