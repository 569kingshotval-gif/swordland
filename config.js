/* Kingshot sign-up page: the only file you edit when a link changes. Paste each link between the quotes. */

/* LEADERSHIP: paste the form links between the quotes. Nothing else needs to change.
   Swordland: Settings tab of the Swordland sheet, rows 20 to 23.
   KvK: the link of the Troops form and the link of the Availability form. */
const LINKS = {
  kvk: {
    troops: 'https://docs.google.com/forms/d/e/1FAIpQLSd2r5T1JmWS-FA1wN1goMqfKL_ayff55JFMNQdYvhLBpkBu5Q/viewform',
    availability: 'https://docs.google.com/forms/d/e/1FAIpQLSf5bqIvntEfnZFxZBk1a_wPygvRoZ17BYEDQcFApm4uIbksnw/viewform'
  },
  swordland: {
    en: 'https://docs.google.com/forms/d/e/1FAIpQLScmxyz0MxmaSAt6IbWzOA7ENtshiZSgz46ViKD8QaxVZFJcqg/viewform',
    es: 'https://docs.google.com/forms/d/e/1FAIpQLSf9NEFrcNCD5l_Ybrw1MYdVxWn_dE7fKfHRCMjYWrHKVJMIsg/viewform',
    it: 'https://docs.google.com/forms/d/e/1FAIpQLSeL9PzjaJ6EWoZ_mVxil4OuBwkLKGpRZCDFi2WXIIr0W-pjFg/viewform',
    ar: 'https://docs.google.com/forms/d/e/1FAIpQLSdgKTSzdlHplCmQF79zcjsyO-Dctzsm--IKGFn6AjyFeLQKSQ/viewform'
  },
   swordlandIce: { 
      en: 'https://docs.google.com/forms/d/e/1FAIpQLSfCypU8vwveXzRgz5JluqSlfCnPBRfCfMnUasovG2QzJnr0Yg/viewform', 
      zh: 'https://docs.google.com/forms/d/e/1FAIpQLSeeERtsBA4ZCmGb6ecD6CixuiTi27bpMWUmnWnyAkANcJHogA/viewform', 
      th: 'https://docs.google.com/forms/d/e/1FAIpQLScrbWDcx4v3tpiMOgOLiDy3ICooMTJQASUg8EoiVK7TOB32fw/viewform' 
   }
};

/* LEADERSHIP: address of the Buffs Poll web app (Apps Script > Deploy > Web app, ends with /exec). */
const POLL_URL = 'https://script.google.com/macros/s/AKfycbx9OvXDe4Y0KDew1jMjefpdljl0KQUjaKgaeH_BMcxvCQ7Hx6jaRe5gdCK4UqOB1GtA/exec';

/* LEADERSHIP: address of the Swordland web app (Swordland sheet > Apps Script > Deploy > Web app, ends with /exec). */
const TEAMS_URL = 'https://script.google.com/macros/s/AKfycbzvlocTMiz3xZk404rmSnEWsW7EFqCcL39FZGqixSh3csegA8jw7acDak17d2V8gbA/exec';
const TEAMS_URL_ICE = 'https://script.google.com/macros/s/AKfycbzjRpW1NxNf8BeQY5MiTNDjHcdqA-25-KueDmmict-ZN2Gw6cV7FpHXP0AGJ-ciaPdO1A/exec';

/* LEADERSHIP: address of the KvK web app (KvK sheet > Apps Script > Deploy > Web app, ends with /exec). */
const KVK_URL = 'https://script.google.com/macros/s/AKfycby-sV_m_JE8_C1SpdR4Z2bt86KwmxDAkPmsPwI24IZpZZiyVnczMQJ63Zaz8MQCUa1bag/exec';

/* LEADERSHIP: address of the Schedule web app (Schedule sheet > Apps Script > Deploy > Web app, ends with /exec). */
const SCHEDULE_URL = 'https://script.google.com/macros/s/AKfycby-t1O88IV0aunTFFImA-ve7zaJFD1s4rE3lR8vz4LpB21ByfIJtznoQCw5n72-vl14Ww/exec';

/* LEADERSHIP: address of the Flamedragon web app (Schedule sheet > Apps Script > Deploy > Web app, ends with /exec). */
const FLAME_URL = 'https://script.google.com/macros/s/AKfycbyq6aJlBDSc0_QAPPLo5oiDv-FTNsiaiwcAb2lNn3kYhBPZJFJPVDHM4HDX8B2czNi9/exec';

const FTEST_URL = 'https://script.google.com/macros/s/AKfycbyrhtkNhEsvh2e9eEGJwQPA-Zx3AQXyYyocoEmPzwtKcEdxxxuUXHfrpqfeGkiltCDKWA/exec'
