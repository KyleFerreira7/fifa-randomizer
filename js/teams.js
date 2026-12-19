/*
  THE HAT: every team the randomizer can draw.

  Star ratings follow EA SPORTS FC 26. The 5★ and 4.5★ clubs match the launch reveal
  (ESPN, SI, Squawka). The 4★ and 3.5★ teams and the national teams are my best estimate,
  so fix any that look wrong in the game: change the number and save.

  Each team:
    id      unique, lower-case (used to remember recent picks)
    name    shown on the card
    short   3 letters on the badge
    league  small line under the name
    stars   5, 4.5, 4 or 3.5
    kind    "club" or "nation"
    colors  [main, second] for the badge
    pattern "solid", "stripes", "hoops", "half" or "sash" (badge design)
*/

const TEAMS = [
  // ---------- 5 stars: clubs ----------
  { id: "real-madrid", name: "Real Madrid", short: "RMA", league: "LALIGA", stars: 5, kind: "club", colors: ["#ffffff", "#c9a227"], pattern: "sash" },
  { id: "barcelona", name: "FC Barcelona", short: "BAR", league: "LALIGA", stars: 5, kind: "club", colors: ["#a50044", "#004d98"], pattern: "stripes" },
  { id: "psg", name: "Paris Saint-Germain", short: "PSG", league: "Ligue 1", stars: 5, kind: "club", colors: ["#004170", "#da291c"], pattern: "hoops" },
  { id: "liverpool", name: "Liverpool", short: "LIV", league: "Premier League", stars: 5, kind: "club", colors: ["#c8102e", "#f6eb61"], pattern: "solid" },
  { id: "man-city", name: "Manchester City", short: "MCI", league: "Premier League", stars: 5, kind: "club", colors: ["#6cabdd", "#1c2c5b"], pattern: "solid" },
  { id: "arsenal", name: "Arsenal", short: "ARS", league: "Premier League", stars: 5, kind: "club", colors: ["#ef0107", "#ffffff"], pattern: "half" },
  { id: "bayern", name: "FC Bayern München", short: "FCB", league: "Bundesliga", stars: 5, kind: "club", colors: ["#dc052d", "#ffffff"], pattern: "hoops" },

  // ---------- 5 stars: national teams ----------
  { id: "france", name: "France", short: "FRA", league: "International", stars: 5, kind: "nation", colors: ["#1f3a93", "#ffffff"], pattern: "solid" },
  { id: "spain", name: "Spain", short: "ESP", league: "International", stars: 5, kind: "nation", colors: ["#c60b1e", "#ffc400"], pattern: "hoops" },
  { id: "england", name: "England", short: "ENG", league: "International", stars: 5, kind: "nation", colors: ["#ffffff", "#cf081f"], pattern: "sash" },
  { id: "portugal", name: "Portugal", short: "POR", league: "International", stars: 5, kind: "nation", colors: ["#c8102e", "#046a38"], pattern: "half" },
  { id: "argentina", name: "Argentina", short: "ARG", league: "International", stars: 5, kind: "nation", colors: ["#75aadb", "#ffffff"], pattern: "stripes" },

  // ---------- 4.5 stars: clubs ----------
  { id: "atletico", name: "Atlético de Madrid", short: "ATM", league: "LALIGA", stars: 4.5, kind: "club", colors: ["#cb3524", "#ffffff"], pattern: "stripes" },
  { id: "newcastle", name: "Newcastle United", short: "NEW", league: "Premier League", stars: 4.5, kind: "club", colors: ["#111111", "#ffffff"], pattern: "stripes" },
  { id: "napoli", name: "Napoli", short: "NAP", league: "Serie A", stars: 4.5, kind: "club", colors: ["#12a0d7", "#ffffff"], pattern: "solid" },
  { id: "dortmund", name: "Borussia Dortmund", short: "BVB", league: "Bundesliga", stars: 4.5, kind: "club", colors: ["#fde100", "#111111"], pattern: "solid" },
  { id: "spurs", name: "Tottenham Hotspur", short: "TOT", league: "Premier League", stars: 4.5, kind: "club", colors: ["#ffffff", "#132257"], pattern: "solid" },
  { id: "chelsea", name: "Chelsea", short: "CHE", league: "Premier League", stars: 4.5, kind: "club", colors: ["#034694", "#ffffff"], pattern: "solid" },
  { id: "aston-villa", name: "Aston Villa", short: "AVL", league: "Premier League", stars: 4.5, kind: "club", colors: ["#670e36", "#95bfe5"], pattern: "half" },
  { id: "man-utd", name: "Manchester United", short: "MUN", league: "Premier League", stars: 4.5, kind: "club", colors: ["#da291c", "#111111"], pattern: "solid" },
  { id: "leverkusen", name: "Bayer 04 Leverkusen", short: "B04", league: "Bundesliga", stars: 4.5, kind: "club", colors: ["#e32221", "#111111"], pattern: "sash" },
  { id: "inter", name: "Inter", short: "INT", league: "Serie A", stars: 4.5, kind: "club", colors: ["#0068a8", "#111111"], pattern: "stripes" },
  { id: "milan", name: "AC Milan", short: "MIL", league: "Serie A", stars: 4.5, kind: "club", colors: ["#fb090b", "#111111"], pattern: "stripes" },
  { id: "juventus", name: "Juventus", short: "JUV", league: "Serie A", stars: 4.5, kind: "club", colors: ["#ffffff", "#111111"], pattern: "stripes" },
  { id: "galatasaray", name: "Galatasaray", short: "GAL", league: "Süper Lig", stars: 4.5, kind: "club", colors: ["#a90432", "#fdb912"], pattern: "half" },

  // ---------- 4.5 stars: national teams ----------
  { id: "germany", name: "Germany", short: "GER", league: "International", stars: 4.5, kind: "nation", colors: ["#ffffff", "#111111"], pattern: "hoops" },
  { id: "brazil", name: "Brazil", short: "BRA", league: "International", stars: 4.5, kind: "nation", colors: ["#ffdf00", "#009c3b"], pattern: "sash" },
  { id: "netherlands", name: "Netherlands", short: "NED", league: "International", stars: 4.5, kind: "nation", colors: ["#f36c21", "#ffffff"], pattern: "solid" },
  { id: "italy", name: "Italy", short: "ITA", league: "International", stars: 4.5, kind: "nation", colors: ["#0064aa", "#ffffff"], pattern: "solid" },

  // ---------- 4 stars: clubs ----------
  { id: "sporting", name: "Sporting CP", short: "SCP", league: "Liga Portugal", stars: 4, kind: "club", colors: ["#008057", "#ffffff"], pattern: "hoops" },
  { id: "benfica", name: "SL Benfica", short: "SLB", league: "Liga Portugal", stars: 4, kind: "club", colors: ["#e83030", "#ffffff"], pattern: "solid" },
  { id: "porto", name: "FC Porto", short: "FCP", league: "Liga Portugal", stars: 4, kind: "club", colors: ["#00428c", "#ffffff"], pattern: "stripes" },
  { id: "roma", name: "Roma", short: "ROM", league: "Serie A", stars: 4, kind: "club", colors: ["#8e1f2f", "#f0bc42"], pattern: "sash" },
  { id: "lazio", name: "Lazio", short: "LAZ", league: "Serie A", stars: 4, kind: "club", colors: ["#87d8f7", "#ffffff"], pattern: "solid" },
  { id: "atalanta", name: "Atalanta", short: "ATA", league: "Serie A", stars: 4, kind: "club", colors: ["#1e71b8", "#111111"], pattern: "stripes" },
  { id: "athletic", name: "Athletic Club", short: "ATH", league: "LALIGA", stars: 4, kind: "club", colors: ["#ee2523", "#ffffff"], pattern: "stripes" },
  { id: "villarreal", name: "Villarreal", short: "VIL", league: "LALIGA", stars: 4, kind: "club", colors: ["#ffe667", "#005187"], pattern: "solid" },
  { id: "real-sociedad", name: "Real Sociedad", short: "RSO", league: "LALIGA", stars: 4, kind: "club", colors: ["#0067b1", "#ffffff"], pattern: "stripes" },
  { id: "betis", name: "Real Betis", short: "BET", league: "LALIGA", stars: 4, kind: "club", colors: ["#00954c", "#ffffff"], pattern: "stripes" },
  { id: "sevilla", name: "Sevilla", short: "SEV", league: "LALIGA", stars: 4, kind: "club", colors: ["#ffffff", "#d4011d"], pattern: "sash" },
  { id: "leipzig", name: "RB Leipzig", short: "RBL", league: "Bundesliga", stars: 4, kind: "club", colors: ["#ffffff", "#dd0741"], pattern: "hoops" },
  { id: "frankfurt", name: "Eintracht Frankfurt", short: "SGE", league: "Bundesliga", stars: 4, kind: "club", colors: ["#111111", "#e1000f"], pattern: "half" },
  { id: "stuttgart", name: "VfB Stuttgart", short: "VFB", league: "Bundesliga", stars: 4, kind: "club", colors: ["#ffffff", "#e32219"], pattern: "hoops" },
  { id: "brighton", name: "Brighton", short: "BHA", league: "Premier League", stars: 4, kind: "club", colors: ["#0057b8", "#ffffff"], pattern: "stripes" },
  { id: "west-ham", name: "West Ham United", short: "WHU", league: "Premier League", stars: 4, kind: "club", colors: ["#7a263a", "#1bb1e7"], pattern: "half" },
  { id: "forest", name: "Nottingham Forest", short: "NFO", league: "Premier League", stars: 4, kind: "club", colors: ["#dd0000", "#ffffff"], pattern: "solid" },
  { id: "palace", name: "Crystal Palace", short: "CRY", league: "Premier League", stars: 4, kind: "club", colors: ["#1b458f", "#c4122e"], pattern: "stripes" },
  { id: "bournemouth", name: "Bournemouth", short: "BOU", league: "Premier League", stars: 4, kind: "club", colors: ["#da291c", "#111111"], pattern: "stripes" },
  { id: "marseille", name: "Olympique de Marseille", short: "OM", league: "Ligue 1", stars: 4, kind: "club", colors: ["#ffffff", "#2faee0"], pattern: "hoops" },
  { id: "monaco", name: "AS Monaco", short: "ASM", league: "Ligue 1", stars: 4, kind: "club", colors: ["#e51b22", "#ffffff"], pattern: "sash" },
  { id: "lille", name: "LOSC Lille", short: "LIL", league: "Ligue 1", stars: 4, kind: "club", colors: ["#e01e13", "#20325f"], pattern: "solid" },
  { id: "lyon", name: "Olympique Lyonnais", short: "OL", league: "Ligue 1", stars: 4, kind: "club", colors: ["#ffffff", "#da0812"], pattern: "sash" },
  { id: "fenerbahce", name: "Fenerbahçe", short: "FEN", league: "Süper Lig", stars: 4, kind: "club", colors: ["#fff200", "#163962"], pattern: "stripes" },
  { id: "psv", name: "PSV", short: "PSV", league: "Eredivisie", stars: 4, kind: "club", colors: ["#ed1c24", "#ffffff"], pattern: "stripes" },
  { id: "ajax", name: "Ajax", short: "AJA", league: "Eredivisie", stars: 4, kind: "club", colors: ["#ffffff", "#d2122e"], pattern: "half" },
  { id: "feyenoord", name: "Feyenoord", short: "FEY", league: "Eredivisie", stars: 4, kind: "club", colors: ["#ffffff", "#e30613"], pattern: "half" },
  { id: "al-nassr", name: "Al Nassr", short: "NAS", league: "Saudi Pro League", stars: 4, kind: "club", colors: ["#fcd116", "#1d3f8f"], pattern: "solid" },
  { id: "al-hilal", name: "Al Hilal", short: "HIL", league: "Saudi Pro League", stars: 4, kind: "club", colors: ["#0e4a9e", "#ffffff"], pattern: "solid" },
  { id: "al-ittihad", name: "Al Ittihad", short: "ITT", league: "Saudi Pro League", stars: 4, kind: "club", colors: ["#111111", "#f6d50b"], pattern: "stripes" },

  // ---------- 4 stars: national teams ----------
  { id: "belgium", name: "Belgium", short: "BEL", league: "International", stars: 4, kind: "nation", colors: ["#e30613", "#111111"], pattern: "solid" },
  { id: "croatia", name: "Croatia", short: "CRO", league: "International", stars: 4, kind: "nation", colors: ["#ffffff", "#e30613"], pattern: "hoops" },
  { id: "uruguay", name: "Uruguay", short: "URU", league: "International", stars: 4, kind: "nation", colors: ["#5cbfeb", "#ffffff"], pattern: "solid" },
  { id: "denmark", name: "Denmark", short: "DEN", league: "International", stars: 4, kind: "nation", colors: ["#c60c30", "#ffffff"], pattern: "solid" },
  { id: "norway", name: "Norway", short: "NOR", league: "International", stars: 4, kind: "nation", colors: ["#ba0c2f", "#00205b"], pattern: "sash" },
  { id: "usa", name: "United States", short: "USA", league: "International", stars: 4, kind: "nation", colors: ["#ffffff", "#0a3161"], pattern: "hoops" },
  { id: "mexico", name: "Mexico", short: "MEX", league: "International", stars: 4, kind: "nation", colors: ["#006847", "#ce1126"], pattern: "solid" },
  { id: "switzerland", name: "Switzerland", short: "SUI", league: "International", stars: 4, kind: "nation", colors: ["#d52b1e", "#ffffff"], pattern: "solid" },
  { id: "turkey", name: "Türkiye", short: "TUR", league: "International", stars: 4, kind: "nation", colors: ["#e30a17", "#ffffff"], pattern: "solid" },
  { id: "morocco", name: "Morocco", short: "MAR", league: "International", stars: 4, kind: "nation", colors: ["#c1272d", "#006233"], pattern: "half" },
  { id: "colombia", name: "Colombia", short: "COL", league: "International", stars: 4, kind: "nation", colors: ["#fcd116", "#003893"], pattern: "solid" },

  // ---------- 3.5 stars: underdogs (off by default) ----------
  { id: "celtic", name: "Celtic", short: "CEL", league: "Scottish Prem", stars: 3.5, kind: "club", colors: ["#018749", "#ffffff"], pattern: "hoops" },
  { id: "rangers", name: "Rangers", short: "RAN", league: "Scottish Prem", stars: 3.5, kind: "club", colors: ["#1b458f", "#ffffff"], pattern: "solid" },
  { id: "inter-miami", name: "Inter Miami CF", short: "MIA", league: "MLS", stars: 3.5, kind: "club", colors: ["#f7b5cd", "#231f20"], pattern: "solid" },
  { id: "la-galaxy", name: "LA Galaxy", short: "LAG", league: "MLS", stars: 3.5, kind: "club", colors: ["#00245d", "#ffd200"], pattern: "sash" },
  { id: "wolves", name: "Wolverhampton", short: "WOL", league: "Premier League", stars: 3.5, kind: "club", colors: ["#fdb913", "#231f20"], pattern: "solid" },
  { id: "fulham", name: "Fulham", short: "FUL", league: "Premier League", stars: 3.5, kind: "club", colors: ["#ffffff", "#111111"], pattern: "solid" },
  { id: "brentford", name: "Brentford", short: "BRE", league: "Premier League", stars: 3.5, kind: "club", colors: ["#e30613", "#ffffff"], pattern: "stripes" },
  { id: "everton", name: "Everton", short: "EVE", league: "Premier League", stars: 3.5, kind: "club", colors: ["#003399", "#ffffff"], pattern: "solid" },
  { id: "valencia", name: "Valencia CF", short: "VAL", league: "LALIGA", stars: 3.5, kind: "club", colors: ["#ffffff", "#ee3524"], pattern: "solid" },
  { id: "girona", name: "Girona FC", short: "GIR", league: "LALIGA", stars: 3.5, kind: "club", colors: ["#e1231b", "#ffffff"], pattern: "stripes" },
  { id: "wolfsburg", name: "VfL Wolfsburg", short: "WOB", league: "Bundesliga", stars: 3.5, kind: "club", colors: ["#65b32e", "#ffffff"], pattern: "solid" },
  { id: "freiburg", name: "SC Freiburg", short: "SCF", league: "Bundesliga", stars: 3.5, kind: "club", colors: ["#e2001a", "#111111"], pattern: "solid" },
  { id: "bologna", name: "Bologna", short: "BOL", league: "Serie A", stars: 3.5, kind: "club", colors: ["#1a2f48", "#a21c26"], pattern: "stripes" },
  { id: "nice", name: "OGC Nice", short: "NIC", league: "Ligue 1", stars: 3.5, kind: "club", colors: ["#e2001a", "#111111"], pattern: "stripes" },
  { id: "lens", name: "RC Lens", short: "RCL", league: "Ligue 1", stars: 3.5, kind: "club", colors: ["#fff200", "#e30613"], pattern: "half" },
  { id: "besiktas", name: "Beşiktaş", short: "BJK", league: "Süper Lig", stars: 3.5, kind: "club", colors: ["#111111", "#ffffff"], pattern: "stripes" },
  { id: "club-brugge", name: "Club Brugge", short: "CLU", league: "Belgian Pro League", stars: 3.5, kind: "club", colors: ["#0074c8", "#111111"], pattern: "stripes" },
  { id: "japan", name: "Japan", short: "JPN", league: "International", stars: 3.5, kind: "nation", colors: ["#1b2a6b", "#ffffff"], pattern: "solid" },
  { id: "korea", name: "Korea Republic", short: "KOR", league: "International", stars: 3.5, kind: "nation", colors: ["#c60c30", "#003478"], pattern: "solid" },
  { id: "austria", name: "Austria", short: "AUT", league: "International", stars: 3.5, kind: "nation", colors: ["#ed2939", "#ffffff"], pattern: "hoops" },
  { id: "scotland", name: "Scotland", short: "SCO", league: "International", stars: 3.5, kind: "nation", colors: ["#1d2a5b", "#ffffff"], pattern: "solid" },
  { id: "canada", name: "Canada", short: "CAN", league: "International", stars: 3.5, kind: "nation", colors: ["#d52b1e", "#ffffff"], pattern: "solid" },
  { id: "poland", name: "Poland", short: "POL", league: "International", stars: 3.5, kind: "nation", colors: ["#ffffff", "#dc143c"], pattern: "hoops" },
];
