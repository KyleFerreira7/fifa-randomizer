/*
  THE HAT: every team the randomizer can draw.

  Star ratings follow EA SPORTS FC 26. The 5★ and 4.5★ clubs match the launch reveal
  (ESPN, SI, Squawka). The 4★ and 3.5★ teams and the national teams are my best estimate,
  so fix any that look wrong in the game: change the number and save.

  Each team:
    id      unique, lower-case (used to remember recent picks)
    name    shown on the card
    short   3 letters (the "Game on! MIL vs BVB" line)
    league  small line under the name
    stars   5, 4.5, 4 or 3.5
    kind    "club" or "nation"
    colors  [main, second]: tint the card and colour the confetti
    light   true for dark crests (Juventus): a soft light glow behind it so it shows on black

  Each team's crest is img/crests/<id>.png (European clubs from the GitHub collection
  luukhopman/football-logos, the rest from Wikipedia). A new team needs a crest file too.
*/

const TEAMS = [
  // ---------- 5 stars: clubs ----------
  { id: "real-madrid", name: "Real Madrid", short: "RMA", league: "LALIGA", stars: 5, kind: "club", colors: ["#ffffff", "#c9a227"] },
  { id: "barcelona", name: "FC Barcelona", short: "BAR", league: "LALIGA", stars: 5, kind: "club", colors: ["#a50044", "#004d98"] },
  { id: "psg", name: "Paris Saint-Germain", short: "PSG", league: "Ligue 1", stars: 5, kind: "club", colors: ["#004170", "#da291c"] },
  { id: "liverpool", name: "Liverpool", short: "LIV", league: "Premier League", stars: 5, kind: "club", colors: ["#c8102e", "#f6eb61"] },
  { id: "man-city", name: "Manchester City", short: "MCI", league: "Premier League", stars: 5, kind: "club", colors: ["#6cabdd", "#1c2c5b"] },
  { id: "arsenal", name: "Arsenal", short: "ARS", league: "Premier League", stars: 5, kind: "club", colors: ["#ef0107", "#ffffff"] },
  { id: "bayern", name: "FC Bayern München", short: "FCB", league: "Bundesliga", stars: 5, kind: "club", colors: ["#dc052d", "#ffffff"] },

  // ---------- 5 stars: national teams ----------
  { id: "france", name: "France", short: "FRA", league: "International", stars: 5, kind: "nation", colors: ["#1f3a93", "#ffffff"] },
  { id: "spain", name: "Spain", short: "ESP", league: "International", stars: 5, kind: "nation", colors: ["#c60b1e", "#ffc400"] },
  { id: "england", name: "England", short: "ENG", league: "International", stars: 5, kind: "nation", colors: ["#ffffff", "#cf081f"] },
  { id: "portugal", name: "Portugal", short: "POR", league: "International", stars: 5, kind: "nation", colors: ["#c8102e", "#046a38"] },
  { id: "argentina", name: "Argentina", short: "ARG", league: "International", stars: 5, kind: "nation", colors: ["#75aadb", "#ffffff"] },

  // ---------- 4.5 stars: clubs ----------
  { id: "atletico", name: "Atlético de Madrid", short: "ATM", league: "LALIGA", stars: 4.5, kind: "club", colors: ["#cb3524", "#ffffff"] },
  { id: "newcastle", name: "Newcastle United", short: "NEW", league: "Premier League", stars: 4.5, kind: "club", colors: ["#111111", "#ffffff"] },
  { id: "napoli", name: "Napoli", short: "NAP", league: "Serie A", stars: 4.5, kind: "club", colors: ["#12a0d7", "#ffffff"] },
  { id: "dortmund", name: "Borussia Dortmund", short: "BVB", league: "Bundesliga", stars: 4.5, kind: "club", colors: ["#fde100", "#111111"] },
  { id: "spurs", name: "Tottenham Hotspur", short: "TOT", league: "Premier League", stars: 4.5, kind: "club", colors: ["#ffffff", "#132257"], light: true },
  { id: "chelsea", name: "Chelsea", short: "CHE", league: "Premier League", stars: 4.5, kind: "club", colors: ["#034694", "#ffffff"] },
  { id: "aston-villa", name: "Aston Villa", short: "AVL", league: "Premier League", stars: 4.5, kind: "club", colors: ["#670e36", "#95bfe5"] },
  { id: "man-utd", name: "Manchester United", short: "MUN", league: "Premier League", stars: 4.5, kind: "club", colors: ["#da291c", "#111111"] },
  { id: "leverkusen", name: "Bayer 04 Leverkusen", short: "B04", league: "Bundesliga", stars: 4.5, kind: "club", colors: ["#e32221", "#111111"] },
  { id: "inter", name: "Inter", short: "INT", league: "Serie A", stars: 4.5, kind: "club", colors: ["#0068a8", "#111111"] },
  { id: "milan", name: "AC Milan", short: "MIL", league: "Serie A", stars: 4.5, kind: "club", colors: ["#fb090b", "#111111"] },
  { id: "juventus", name: "Juventus", short: "JUV", league: "Serie A", stars: 4.5, kind: "club", colors: ["#ffffff", "#111111"], light: true },
  { id: "galatasaray", name: "Galatasaray", short: "GAL", league: "Süper Lig", stars: 4.5, kind: "club", colors: ["#a90432", "#fdb912"] },

  // ---------- 4.5 stars: national teams ----------
  { id: "germany", name: "Germany", short: "GER", league: "International", stars: 4.5, kind: "nation", colors: ["#ffffff", "#111111"] },
  { id: "brazil", name: "Brazil", short: "BRA", league: "International", stars: 4.5, kind: "nation", colors: ["#ffdf00", "#009c3b"] },
  { id: "netherlands", name: "Netherlands", short: "NED", league: "International", stars: 4.5, kind: "nation", colors: ["#f36c21", "#ffffff"] },
  { id: "italy", name: "Italy", short: "ITA", league: "International", stars: 4.5, kind: "nation", colors: ["#0064aa", "#ffffff"] },

  // ---------- 4 stars: clubs ----------
  { id: "sporting", name: "Sporting CP", short: "SCP", league: "Liga Portugal", stars: 4, kind: "club", colors: ["#008057", "#ffffff"] },
  { id: "benfica", name: "SL Benfica", short: "SLB", league: "Liga Portugal", stars: 4, kind: "club", colors: ["#e83030", "#ffffff"] },
  { id: "porto", name: "FC Porto", short: "FCP", league: "Liga Portugal", stars: 4, kind: "club", colors: ["#00428c", "#ffffff"] },
  { id: "roma", name: "Roma", short: "ROM", league: "Serie A", stars: 4, kind: "club", colors: ["#8e1f2f", "#f0bc42"] },
  { id: "lazio", name: "Lazio", short: "LAZ", league: "Serie A", stars: 4, kind: "club", colors: ["#87d8f7", "#ffffff"] },
  { id: "atalanta", name: "Atalanta", short: "ATA", league: "Serie A", stars: 4, kind: "club", colors: ["#1e71b8", "#111111"] },
  { id: "athletic", name: "Athletic Club", short: "ATH", league: "LALIGA", stars: 4, kind: "club", colors: ["#ee2523", "#ffffff"] },
  { id: "villarreal", name: "Villarreal", short: "VIL", league: "LALIGA", stars: 4, kind: "club", colors: ["#ffe667", "#005187"] },
  { id: "real-sociedad", name: "Real Sociedad", short: "RSO", league: "LALIGA", stars: 4, kind: "club", colors: ["#0067b1", "#ffffff"] },
  { id: "betis", name: "Real Betis", short: "BET", league: "LALIGA", stars: 4, kind: "club", colors: ["#00954c", "#ffffff"] },
  { id: "sevilla", name: "Sevilla", short: "SEV", league: "LALIGA", stars: 4, kind: "club", colors: ["#ffffff", "#d4011d"] },
  { id: "leipzig", name: "RB Leipzig", short: "RBL", league: "Bundesliga", stars: 4, kind: "club", colors: ["#ffffff", "#dd0741"] },
  { id: "frankfurt", name: "Eintracht Frankfurt", short: "SGE", league: "Bundesliga", stars: 4, kind: "club", colors: ["#111111", "#e1000f"] },
  { id: "stuttgart", name: "VfB Stuttgart", short: "VFB", league: "Bundesliga", stars: 4, kind: "club", colors: ["#ffffff", "#e32219"] },
  { id: "brighton", name: "Brighton", short: "BHA", league: "Premier League", stars: 4, kind: "club", colors: ["#0057b8", "#ffffff"] },
  { id: "west-ham", name: "West Ham United", short: "WHU", league: "Premier League", stars: 4, kind: "club", colors: ["#7a263a", "#1bb1e7"] },
  { id: "forest", name: "Nottingham Forest", short: "NFO", league: "Premier League", stars: 4, kind: "club", colors: ["#dd0000", "#ffffff"] },
  { id: "palace", name: "Crystal Palace", short: "CRY", league: "Premier League", stars: 4, kind: "club", colors: ["#1b458f", "#c4122e"] },
  { id: "bournemouth", name: "Bournemouth", short: "BOU", league: "Premier League", stars: 4, kind: "club", colors: ["#da291c", "#111111"] },
  { id: "marseille", name: "Olympique de Marseille", short: "OM", league: "Ligue 1", stars: 4, kind: "club", colors: ["#ffffff", "#2faee0"] },
  { id: "monaco", name: "AS Monaco", short: "ASM", league: "Ligue 1", stars: 4, kind: "club", colors: ["#e51b22", "#ffffff"] },
  { id: "lille", name: "LOSC Lille", short: "LIL", league: "Ligue 1", stars: 4, kind: "club", colors: ["#e01e13", "#20325f"] },
  { id: "lyon", name: "Olympique Lyonnais", short: "OL", league: "Ligue 1", stars: 4, kind: "club", colors: ["#ffffff", "#da0812"] },
  { id: "fenerbahce", name: "Fenerbahçe", short: "FEN", league: "Süper Lig", stars: 4, kind: "club", colors: ["#fff200", "#163962"] },
  { id: "psv", name: "PSV", short: "PSV", league: "Eredivisie", stars: 4, kind: "club", colors: ["#ed1c24", "#ffffff"] },
  { id: "ajax", name: "Ajax", short: "AJA", league: "Eredivisie", stars: 4, kind: "club", colors: ["#ffffff", "#d2122e"] },
  { id: "feyenoord", name: "Feyenoord", short: "FEY", league: "Eredivisie", stars: 4, kind: "club", colors: ["#ffffff", "#e30613"] },
  { id: "al-nassr", name: "Al Nassr", short: "NAS", league: "Saudi Pro League", stars: 4, kind: "club", colors: ["#fcd116", "#1d3f8f"] },
  { id: "al-hilal", name: "Al Hilal", short: "HIL", league: "Saudi Pro League", stars: 4, kind: "club", colors: ["#0e4a9e", "#ffffff"] },
  { id: "al-ittihad", name: "Al Ittihad", short: "ITT", league: "Saudi Pro League", stars: 4, kind: "club", colors: ["#111111", "#f6d50b"] },

  // ---------- 4 stars: national teams ----------
  { id: "belgium", name: "Belgium", short: "BEL", league: "International", stars: 4, kind: "nation", colors: ["#e30613", "#111111"] },
  { id: "croatia", name: "Croatia", short: "CRO", league: "International", stars: 4, kind: "nation", colors: ["#ffffff", "#e30613"] },
  { id: "uruguay", name: "Uruguay", short: "URU", league: "International", stars: 4, kind: "nation", colors: ["#5cbfeb", "#ffffff"] },
  { id: "denmark", name: "Denmark", short: "DEN", league: "International", stars: 4, kind: "nation", colors: ["#c60c30", "#ffffff"] },
  { id: "norway", name: "Norway", short: "NOR", league: "International", stars: 4, kind: "nation", colors: ["#ba0c2f", "#00205b"] },
  { id: "usa", name: "United States", short: "USA", league: "International", stars: 4, kind: "nation", colors: ["#ffffff", "#0a3161"] },
  { id: "mexico", name: "Mexico", short: "MEX", league: "International", stars: 4, kind: "nation", colors: ["#006847", "#ce1126"] },
  { id: "switzerland", name: "Switzerland", short: "SUI", league: "International", stars: 4, kind: "nation", colors: ["#d52b1e", "#ffffff"], light: true },
  { id: "turkey", name: "Türkiye", short: "TUR", league: "International", stars: 4, kind: "nation", colors: ["#e30a17", "#ffffff"] },
  { id: "morocco", name: "Morocco", short: "MAR", league: "International", stars: 4, kind: "nation", colors: ["#c1272d", "#006233"] },
  { id: "colombia", name: "Colombia", short: "COL", league: "International", stars: 4, kind: "nation", colors: ["#fcd116", "#003893"] },

  // ---------- 3.5 stars: underdogs. Not drawn at the moment: the 3.5★ button was removed
  // (2026-12-19) to fit the screen. To bring them back, add 3.5 to STAR_LEVELS in js/app.js.
  { id: "celtic", name: "Celtic", short: "CEL", league: "Scottish Prem", stars: 3.5, kind: "club", colors: ["#018749", "#ffffff"] },
  { id: "rangers", name: "Rangers", short: "RAN", league: "Scottish Prem", stars: 3.5, kind: "club", colors: ["#1b458f", "#ffffff"] },
  { id: "inter-miami", name: "Inter Miami CF", short: "MIA", league: "MLS", stars: 3.5, kind: "club", colors: ["#f7b5cd", "#231f20"], light: true },
  { id: "la-galaxy", name: "LA Galaxy", short: "LAG", league: "MLS", stars: 3.5, kind: "club", colors: ["#00245d", "#ffd200"] },
  { id: "wolves", name: "Wolverhampton", short: "WOL", league: "Premier League", stars: 3.5, kind: "club", colors: ["#fdb913", "#231f20"] },
  { id: "fulham", name: "Fulham", short: "FUL", league: "Premier League", stars: 3.5, kind: "club", colors: ["#ffffff", "#111111"] },
  { id: "brentford", name: "Brentford", short: "BRE", league: "Premier League", stars: 3.5, kind: "club", colors: ["#e30613", "#ffffff"] },
  { id: "everton", name: "Everton", short: "EVE", league: "Premier League", stars: 3.5, kind: "club", colors: ["#003399", "#ffffff"] },
  { id: "valencia", name: "Valencia CF", short: "VAL", league: "LALIGA", stars: 3.5, kind: "club", colors: ["#ffffff", "#ee3524"] },
  { id: "girona", name: "Girona FC", short: "GIR", league: "LALIGA", stars: 3.5, kind: "club", colors: ["#e1231b", "#ffffff"] },
  { id: "wolfsburg", name: "VfL Wolfsburg", short: "WOB", league: "Bundesliga", stars: 3.5, kind: "club", colors: ["#65b32e", "#ffffff"] },
  { id: "freiburg", name: "SC Freiburg", short: "SCF", league: "Bundesliga", stars: 3.5, kind: "club", colors: ["#e2001a", "#111111"] },
  { id: "bologna", name: "Bologna", short: "BOL", league: "Serie A", stars: 3.5, kind: "club", colors: ["#1a2f48", "#a21c26"] },
  { id: "nice", name: "OGC Nice", short: "NIC", league: "Ligue 1", stars: 3.5, kind: "club", colors: ["#e2001a", "#111111"] },
  { id: "lens", name: "RC Lens", short: "RCL", league: "Ligue 1", stars: 3.5, kind: "club", colors: ["#fff200", "#e30613"] },
  { id: "besiktas", name: "Beşiktaş", short: "BJK", league: "Süper Lig", stars: 3.5, kind: "club", colors: ["#111111", "#ffffff"] },
  { id: "club-brugge", name: "Club Brugge", short: "CLU", league: "Belgian Pro League", stars: 3.5, kind: "club", colors: ["#0074c8", "#111111"] },
  { id: "japan", name: "Japan", short: "JPN", league: "International", stars: 3.5, kind: "nation", colors: ["#1b2a6b", "#ffffff"] },
  { id: "korea", name: "Korea Republic", short: "KOR", league: "International", stars: 3.5, kind: "nation", colors: ["#c60c30", "#003478"] },
  { id: "austria", name: "Austria", short: "AUT", league: "International", stars: 3.5, kind: "nation", colors: ["#ed2939", "#ffffff"] },
  { id: "scotland", name: "Scotland", short: "SCO", league: "International", stars: 3.5, kind: "nation", colors: ["#1d2a5b", "#ffffff"] },
  { id: "canada", name: "Canada", short: "CAN", league: "International", stars: 3.5, kind: "nation", colors: ["#d52b1e", "#ffffff"] },
  { id: "poland", name: "Poland", short: "POL", league: "International", stars: 3.5, kind: "nation", colors: ["#ffffff", "#dc143c"] },
];
