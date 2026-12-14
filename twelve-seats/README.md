# The Twelve Seats

A 16:9 interactive artwork about the Chinese zodiac, political archives, and the difference between hindsight and foresight.

## Run

```bash
node server/index.js
```

Open `http://127.0.0.1:4320`.

## Current Slice

The United States archive covers all 15 presidential terms from Truman through the current Trump term. The United Kingdom archive covers all 19 prime ministerial terms from Attlee through Starmer. France has a completed Fifth Republic main archive with 10 terms and a 25-term Fourth Republic ghost layer. Russia has a Russian Federation main archive with 4 terms and a 7-term USSR ghost layer. China has a complete PRC archive with 6 terms beginning with Mao Zedong in 1949; the Republic of China period is excluded. The full China archive is retained locally in the git-ignored `private/china-archive/` directory for this public repository. Germany has a complete Federal Chancellor archive covering 10 terms from Adenauer through Merz. Japan has a complete prime ministerial timeline with 41 tenures from 1945 to Takaichi, using a compact two-event minimum per term. India has a complete prime ministerial archive with 18 tenures from Nehru through Modi. Canada has a complete prime ministerial archive with 15 tenures from Mackenzie King through Carney. Australia has a complete prime ministerial archive with 20 tenures from Curtin through Albanese, including both Rudd ministries. Italy has a complete prime ministerial archive with 46 tenures from Parri through Meloni, including repeated governments led by Fanfani, Andreotti, and Berlusconi. Brazil has a complete presidential archive with 26 tenures from Vargas through Lula, including acting presidents and the 1969 military junta interregnum. Mexico has a complete presidential archive with 15 tenures from Ávila Camacho through Sheinbaum. Argentina has a complete presidential archive with 33 tenures from Farrell through Milei, including military governments and short acting presidencies. South Korea has a complete presidential and acting archive with 27 tenures from Rhee through Lee Jae-myung. Indonesia has a complete presidential archive with 9 tenures from Sukarno through Prabowo. Turkey has a complete effective-executive archive with 35 tenures from Saracoğlu through Erdoğan, spanning the prime ministerial and presidential systems. Saudi Arabia has a complete effective-executive archive with 8 tenures from Ibn Saud through Mohammed bin Salman. South Africa has a complete effective-executive archive with 12 tenures from Smuts through Ramaphosa. The European Union archive covers the 14 Commission presidencies from Hallstein through von der Leyen. China is currently unavailable in the public build: its complete local archive is not present under `public/`, and the public interface shows a visible but disabled `CHINA` button in Explore plus an `ARCHIVE UNAVAILABLE` map response. The app loads archive files only for countries whose status is `active`. The African Union archive covers the 6 AU Commission chairs from Essy through Youssouf. Every main term has curated events, a Record summary, a Zodiac Reading, and a Counter-reading. The Richard Nixon boundary case remains the opening blind test. Use `EXPLORE THE MAP` to switch between active archives. Two-country comparison now covers every active archive; remaining G20 sovereign archives are the next phase.

## Cover Typography

The cover background uses the twelve zodiac characters rendered in Small Seal Script with the Chong Xi Small Seal typeface by Academia Sinica. The font is included unmodified under CC BY-ND 3.0 TW or later; attribution and license details are in `public/assets/licenses/ChongxiSmallSeal-LICENSE.txt`.

## Map

Natural Earth 1:110m Admin 0 Countries, projected with the Natural Earth projection into a 1920 x 1080 SVG viewBox. Taiwan island geometry is merged into China's national outline and interaction area. The national outline does not include a nine-dash line overlay. The source data is public domain. Regenerate the paths with:

```bash
python3 scripts/build-map.py
```

## Local China Archive

Because this repository is public, the complete China archive is excluded from version control and stored in `private/china-archive/`:

- `leaders.json`
- `events.json` (28 curated events)
- `diplomatic.json` (54 China-related diplomatic events removed from the public diplomatic file)
- `sources.json` (China-only source entries removed from the public source list)

The production site publishes only `public/`. In the default disabled state, there are no China leader/event files, no China diplomatic events, and no China-only source entries under `public/`.

Use the local archive controls from this directory:

```bash
node scripts/china-archive.mjs status
node scripts/china-archive.mjs disable
node scripts/china-archive.mjs enable
```

The equivalent package scripts are `npm run china:status`, `npm run china:disable`, and `npm run china:enable`. `enable` deliberately writes the complete China archive back into `public/` and switches China to `active`; do not deploy that state unless you intend to re-enable the region. `disable` copies the latest public China fragments back into the private archive before removing them, so repeated use is safe.

## Data Rules

- Birth Sign uses the Chinese lunisolar year and marks boundary cases.
- Term Sign uses the Gregorian year of taking office.
- Predictions use structured tags, never leader names or display copy.
- The work is an artistic inference, not a political forecast.

## Controls

- Start with the blind test.
- Click any highlighted active country to open its archive.
- Unavailable archives stay visible in the Explore list as disabled buttons; clicking China on the map displays `ARCHIVE UNAVAILABLE`.
- Open the audit to compare Hindsight and Blind Oracle.
- Use `COMPARE TWO COUNTRIES` to compare leader pairs and diplomatic events across active archives. The selected pair is connected by a thin solid red arc between their capitals on the world map.
- Run a future forecast to see a probability distribution, not a specific person.
