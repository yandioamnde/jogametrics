// Listings that the name search in update-coaches.mjs cannot keep current.

/* Teams read straight from their own Wikidata item (national sides, clubs the fixtures list
   under another name). The head coach is refreshed from Wikidata on every run. */
export const BY_ITEM = [
  { team: 'Germany', sport: 'soccer', item: 'Q43310' },
  { team: 'Netherlands', sport: 'soccer', item: 'Q47050' },
  { team: 'Italy', sport: 'soccer', item: 'Q676899' },
  { team: 'Portugal', sport: 'soccer', item: 'Q267245' },
  { team: 'Argentina', sport: 'soccer', item: 'Q79800' },
  { team: 'Atlético de Madrid', sport: 'soccer', item: 'Q8701' },
  { team: 'Paris Saint-Germain', sport: 'soccer', item: 'Q483020' },
  { team: 'LOSC Lille', sport: 'soccer', item: 'Q19516' },
  { team: 'PSV', sport: 'soccer', item: 'Q11938' },
  { team: 'Fenerbahçe', sport: 'soccer', item: 'Q6601875' },
];

/* Appointments Wikidata does not state, or states out of date. Each was checked by hand against
   the linked report on `checked`; edit this list when one changes. */
export const CHECKED = [
  { team: 'Real Madrid Baloncesto', sport: 'basketball', name: 'Pedro Martínez', nat: 'Spain', since: '2026-07-06', until: '2029', wd: 'Q638473', checked: '2026-12-04',
    source: 'https://en.ara.cat/sports/pedro-martinez-new-coach-of-real-madrid-basketball_25_5790466.html' },
  { team: 'Panathinaikos BC', sport: 'basketball', name: 'Željko Obradović', nat: 'Serbia', since: '2026-06-21', until: '2029', wd: 'Q393705', checked: '2026-12-04',
    source: 'https://www.eurohoops.net/en/euroleague/1982829/panathinaikos-officially-announces-the-return-of-zeljko-obradovic/' },
  { team: 'Carlos Alcaraz Team', sport: 'tennis', name: 'Samuel López', nat: 'Spain', since: '2025-12', until: '', wd: 'Q114315596', checked: '2026-12-04',
    source: 'https://www.tennis365.com/tennis-features/who-is-samuel-lopez-man-set-to-lead-carlos-alcaraz-new-era-post-ferrero' },
  { team: 'Jannik Sinner Team', sport: 'tennis', name: 'Simone Vagnozzi', nat: 'Italy', since: '2022-02', until: '', wd: 'Q1637195', checked: '2026-12-04',
    source: 'https://www.tennismajors.com/atp/sinner-and-cahill-to-end-coaching-partnership-after-2026-norman-joins-the-team-865986.html' },
  { team: 'Iga Świątek Team', sport: 'tennis', name: 'Francisco Roig', nat: 'Spain', since: '2026-04', until: '', wd: 'Q773531', checked: '2026-12-04',
    source: 'https://www.wtatennis.com/news/4480791/swiatek-adds-coach-francisco-roig-to-her-team' },
];
