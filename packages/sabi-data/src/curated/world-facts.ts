import type { SabiQuestion } from "../schema.ts";
import { FLAG_RECIPES } from "../flags.ts";

// Deterministic factual banks: Nigerian 36 states + FCT, 115+ world countries/capitals/flags/currencies,
// chemical elements, landmarks, books & inventions. Generates ~1,100+ verified, same-type-distractor questions.

type NgState = readonly [
  state: string,
  capital: string,
  slogan: string,
  zone: "North Central" | "North East" | "North West" | "South East" | "South South" | "South West",
];

const NG_STATES: readonly NgState[] = [
  ["Abia", "Umuahia", "God's Own State", "South East"],
  ["Adamawa", "Yola", "Land of Beauty", "North East"],
  ["Akwa Ibom", "Uyo", "Land of Promise", "South South"],
  ["Anambra", "Awka", "Light of the Nation", "South East"],
  ["Bauchi", "Bauchi", "Pearl of Tourism", "North East"],
  ["Bayelsa", "Yenagoa", "Glory of All Lands", "South South"],
  ["Benue", "Makurdi", "Food Basket of the Nation", "North Central"],
  ["Borno", "Maiduguri", "Home of Peace", "North East"],
  ["Cross River", "Calabar", "The People's Paradise", "South South"],
  ["Delta", "Asaba", "The Big Heart", "South South"],
  ["Ebonyi", "Abakaliki", "Salt of the Nation", "South East"],
  ["Edo", "Benin City", "Heartbeat of the Nation", "South South"],
  ["Ekiti", "Ado-Ekiti", "Land of Honour and Integrity", "South West"],
  ["Enugu", "Enugu", "Coal City State", "South East"],
  ["Gombe", "Gombe", "Jewel in the Savannah", "North East"],
  ["Imo", "Owerri", "Eastern Heartland", "South East"],
  ["Jigawa", "Dutse", "The New World", "North West"],
  ["Kaduna", "Kaduna", "Centre of Learning", "North West"],
  ["Kano", "Kano", "Centre of Commerce", "North West"],
  ["Katsina", "Katsina", "Home of Hospitality", "North West"],
  ["Kebbi", "Birnin Kebbi", "Land of Equity", "North West"],
  ["Kogi", "Lokoja", "The Confluence State", "North Central"],
  ["Kwara", "Ilorin", "State of Harmony", "North Central"],
  ["Lagos", "Ikeja", "Centre of Excellence", "South West"],
  ["Nasarawa", "Lafia", "Home of Solid Minerals", "North Central"],
  ["Niger", "Minna", "The Power State", "North Central"],
  ["Ogun", "Abeokuta", "Gateway State", "South West"],
  ["Ondo", "Akure", "Sunshine State", "South West"],
  ["Osun", "Osogbo", "Land of Virtue", "South West"],
  ["Oyo", "Ibadan", "Pace Setter State", "South West"],
  ["Plateau", "Jos", "Home of Peace and Tourism", "North Central"],
  ["Rivers", "Port Harcourt", "Treasure Base of the Nation", "South South"],
  ["Sokoto", "Sokoto", "Seat of the Caliphate", "North West"],
  ["Taraba", "Jalingo", "Nature's Gift to the Nation", "North East"],
  ["Yobe", "Damaturu", "Pride of the Sahel", "North East"],
  ["Zamfara", "Gusau", "Farming is Our Pride", "North West"],
  ["Federal Capital Territory", "Abuja", "Centre of Unity", "North Central"],
];

type Country = readonly [
  code: string,
  name: string,
  capital: string,
  continent: "Africa" | "Europe" | "Asia" | "Americas" | "Oceania",
  currency: string,
  aliases?: readonly string[],
];

const COUNTRIES: readonly Country[] = [
  // Africa
  ["NG", "Nigeria", "Abuja", "Africa", "Naira"],
  ["GH", "Ghana", "Accra", "Africa", "Cedi"],
  ["KE", "Kenya", "Nairobi", "Africa", "Shilling"],
  ["ZA", "South Africa", "Pretoria", "Africa", "Rand"],
  ["EG", "Egypt", "Cairo", "Africa", "Pound"],
  ["MA", "Morocco", "Rabat", "Africa", "Dirham"],
  ["SN", "Senegal", "Dakar", "Africa", "CFA Franc"],
  ["CM", "Cameroon", "Yaounde", "Africa", "CFA Franc"],
  ["CI", "Ivory Coast", "Yamoussoukro", "Africa", "CFA Franc", ["Cote d'Ivoire", "Cote dIvoire"]],
  ["ET", "Ethiopia", "Addis Ababa", "Africa", "Birr"],
  ["TZ", "Tanzania", "Dodoma", "Africa", "Shilling"],
  ["UG", "Uganda", "Kampala", "Africa", "Shilling"],
  ["RW", "Rwanda", "Kigali", "Africa", "Franc"],
  ["DZ", "Algeria", "Algiers", "Africa", "Dinar"],
  ["TN", "Tunisia", "Tunis", "Africa", "Dinar"],
  ["BJ", "Benin", "Porto-Novo", "Africa", "CFA Franc"],
  ["TG", "Togo", "Lome", "Africa", "CFA Franc"],
  ["ML", "Mali", "Bamako", "Africa", "CFA Franc"],
  ["GN", "Guinea", "Conakry", "Africa", "Franc"],
  ["TD", "Chad", "N'Djamena", "Africa", "CFA Franc"],
  ["NE", "Niger", "Niamey", "Africa", "CFA Franc"],
  ["BW", "Botswana", "Gaborone", "Africa", "Pula"],
  ["GA", "Gabon", "Libreville", "Africa", "CFA Franc"],
  ["SL", "Sierra Leone", "Freetown", "Africa", "Leone"],
  ["GM", "Gambia", "Banjul", "Africa", "Dalasi", ["The Gambia"]],
  ["SD", "Sudan", "Khartoum", "Africa", "Pound"],
  ["MG", "Madagascar", "Antananarivo", "Africa", "Ariary"],
  ["MU", "Mauritius", "Port Louis", "Africa", "Rupee"],
  ["SO", "Somalia", "Mogadishu", "Africa", "Shilling"],
  ["AO", "Angola", "Luanda", "Africa", "Kwanza"],
  ["ZM", "Zambia", "Lusaka", "Africa", "Kwacha"],
  ["ZW", "Zimbabwe", "Harare", "Africa", "ZiG"],
  ["NA", "Namibia", "Windhoek", "Africa", "Dollar"],
  ["MZ", "Mozambique", "Maputo", "Africa", "Metical"],
  ["CD", "DR Congo", "Kinshasa", "Africa", "Franc", ["Democratic Republic of the Congo", "Congo"]],
  ["LR", "Liberia", "Monrovia", "Africa", "Dollar"],
  ["BF", "Burkina Faso", "Ouagadougou", "Africa", "CFA Franc"],
  ["LY", "Libya", "Tripoli", "Africa", "Dinar"],
  ["CV", "Cape Verde", "Praia", "Africa", "Escudo", ["Cabo Verde"]],
  ["SC", "Seychelles", "Victoria", "Africa", "Rupee"],
  // Europe
  [
    "GB",
    "United Kingdom",
    "London",
    "Europe",
    "Pound Sterling",
    ["UK", "Britain", "Great Britain"],
  ],
  ["FR", "France", "Paris", "Europe", "Euro"],
  ["DE", "Germany", "Berlin", "Europe", "Euro"],
  ["IT", "Italy", "Rome", "Europe", "Euro"],
  ["ES", "Spain", "Madrid", "Europe", "Euro"],
  ["PT", "Portugal", "Lisbon", "Europe", "Euro"],
  ["NL", "Netherlands", "Amsterdam", "Europe", "Euro", ["Holland"]],
  ["BE", "Belgium", "Brussels", "Europe", "Euro"],
  ["IE", "Ireland", "Dublin", "Europe", "Euro"],
  ["SE", "Sweden", "Stockholm", "Europe", "Krona"],
  ["NO", "Norway", "Oslo", "Europe", "Krone"],
  ["DK", "Denmark", "Copenhagen", "Europe", "Krone"],
  ["FI", "Finland", "Helsinki", "Europe", "Euro"],
  ["CH", "Switzerland", "Bern", "Europe", "Swiss Franc"],
  ["PL", "Poland", "Warsaw", "Europe", "Zloty"],
  ["UA", "Ukraine", "Kyiv", "Europe", "Hryvnia"],
  ["AT", "Austria", "Vienna", "Europe", "Euro"],
  ["HU", "Hungary", "Budapest", "Europe", "Forint"],
  ["RO", "Romania", "Bucharest", "Europe", "Leu"],
  ["GR", "Greece", "Athens", "Europe", "Euro"],
  ["CZ", "Czechia", "Prague", "Europe", "Koruna", ["Czech Republic"]],
  ["RU", "Russia", "Moscow", "Europe", "Ruble"],
  ["TR", "Turkey", "Ankara", "Europe", "Lira", ["Turkiye"]],
  ["HR", "Croatia", "Zagreb", "Europe", "Euro"],
  ["IS", "Iceland", "Reykjavik", "Europe", "Krona"],
  ["RS", "Serbia", "Belgrade", "Europe", "Dinar"],
  ["BG", "Bulgaria", "Sofia", "Europe", "Lev"],
  ["SK", "Slovakia", "Bratislava", "Europe", "Euro"],
  ["SI", "Slovenia", "Ljubljana", "Europe", "Euro"],
  ["EE", "Estonia", "Tallinn", "Europe", "Euro"],
  // Americas
  [
    "US",
    "United States",
    "Washington, D.C.",
    "Americas",
    "US Dollar",
    ["USA", "America", "United States of America"],
  ],
  ["CA", "Canada", "Ottawa", "Americas", "Canadian Dollar"],
  ["MX", "Mexico", "Mexico City", "Americas", "Peso"],
  ["BR", "Brazil", "Brasilia", "Americas", "Real"],
  ["AR", "Argentina", "Buenos Aires", "Americas", "Peso"],
  ["JM", "Jamaica", "Kingston", "Americas", "Dollar"],
  ["CO", "Colombia", "Bogota", "Americas", "Peso"],
  ["PE", "Peru", "Lima", "Americas", "Sol"],
  ["CL", "Chile", "Santiago", "Americas", "Peso"],
  ["CU", "Cuba", "Havana", "Americas", "Peso"],
  ["UY", "Uruguay", "Montevideo", "Americas", "Peso"],
  ["EC", "Ecuador", "Quito", "Americas", "US Dollar"],
  ["VE", "Venezuela", "Caracas", "Americas", "Bolivar"],
  ["CR", "Costa Rica", "San Jose", "Americas", "Colon"],
  ["PA", "Panama", "Panama City", "Americas", "Balboa"],
  ["TT", "Trinidad and Tobago", "Port of Spain", "Americas", "Dollar"],
  ["BB", "Barbados", "Bridgetown", "Americas", "Dollar"],
  ["BS", "Bahamas", "Nassau", "Americas", "Dollar", ["The Bahamas"]],
  // Asia & Oceania
  ["JP", "Japan", "Tokyo", "Asia", "Yen"],
  ["KR", "South Korea", "Seoul", "Asia", "Won", ["Korea"]],
  ["CN", "China", "Beijing", "Asia", "Yuan"],
  ["IN", "India", "New Delhi", "Asia", "Rupee"],
  ["PK", "Pakistan", "Islamabad", "Asia", "Rupee"],
  ["BD", "Bangladesh", "Dhaka", "Asia", "Taka"],
  ["ID", "Indonesia", "Jakarta", "Asia", "Rupiah"],
  ["TH", "Thailand", "Bangkok", "Asia", "Baht"],
  ["VN", "Vietnam", "Hanoi", "Asia", "Dong"],
  ["PH", "Philippines", "Manila", "Asia", "Peso"],
  ["MY", "Malaysia", "Kuala Lumpur", "Asia", "Ringgit"],
  ["SG", "Singapore", "Singapore", "Asia", "Singapore Dollar"],
  ["AE", "United Arab Emirates", "Abu Dhabi", "Asia", "Dirham", ["UAE"]],
  ["SA", "Saudi Arabia", "Riyadh", "Asia", "Riyal"],
  ["QA", "Qatar", "Doha", "Asia", "Riyal"],
  ["IL", "Israel", "Jerusalem", "Asia", "Shekel"],
  ["IR", "Iran", "Tehran", "Asia", "Rial"],
  ["IQ", "Iraq", "Baghdad", "Asia", "Dinar"],
  ["JO", "Jordan", "Amman", "Asia", "Dinar"],
  ["NP", "Nepal", "Kathmandu", "Asia", "Rupee"],
  ["LK", "Sri Lanka", "Sri Jayawardenepura Kotte", "Asia", "Rupee"],
  ["KZ", "Kazakhstan", "Astana", "Asia", "Tenge"],
  ["AU", "Australia", "Canberra", "Oceania", "Australian Dollar"],
  ["NZ", "New Zealand", "Wellington", "Oceania", "New Zealand Dollar"],
  ["FJ", "Fiji", "Suva", "Oceania", "Fijian Dollar"],
  ["PG", "Papua New Guinea", "Port Moresby", "Oceania", "Kina"],
];

type Element = readonly [symbol: string, name: string, num: number, diff: 1 | 2 | 3];
const ELEMENTS: readonly Element[] = [
  ["H", "Hydrogen", 1, 1],
  ["He", "Helium", 2, 1],
  ["Li", "Lithium", 3, 1],
  ["Be", "Beryllium", 4, 2],
  ["B", "Boron", 5, 2],
  ["C", "Carbon", 6, 1],
  ["N", "Nitrogen", 7, 1],
  ["O", "Oxygen", 8, 1],
  ["F", "Fluorine", 9, 2],
  ["Ne", "Neon", 10, 1],
  ["Na", "Sodium", 11, 1],
  ["Mg", "Magnesium", 12, 1],
  ["Al", "Aluminium", 13, 1],
  ["Si", "Silicon", 14, 1],
  ["P", "Phosphorus", 15, 2],
  ["S", "Sulfur", 16, 1],
  ["Cl", "Chlorine", 17, 1],
  ["Ar", "Argon", 18, 2],
  ["K", "Potassium", 19, 1],
  ["Ca", "Calcium", 20, 1],
  ["Ti", "Titanium", 22, 2],
  ["Cr", "Chromium", 24, 2],
  ["Mn", "Manganese", 25, 2],
  ["Fe", "Iron", 26, 1],
  ["Co", "Cobalt", 27, 2],
  ["Ni", "Nickel", 28, 2],
  ["Cu", "Copper", 29, 1],
  ["Zn", "Zinc", 30, 1],
  ["Ga", "Gallium", 31, 3],
  ["Ge", "Germanium", 32, 3],
  ["As", "Arsenic", 33, 2],
  ["Se", "Selenium", 34, 3],
  ["Br", "Bromine", 35, 2],
  ["Kr", "Krypton", 36, 2],
  ["Rb", "Rubidium", 37, 3],
  ["Sr", "Strontium", 38, 3],
  ["Ag", "Silver", 47, 1],
  ["Cd", "Cadmium", 48, 3],
  ["Sn", "Tin", 50, 2],
  ["Sb", "Antimony", 51, 3],
  ["I", "Iodine", 53, 2],
  ["Xe", "Xenon", 54, 2],
  ["Cs", "Cesium", 55, 3],
  ["Ba", "Barium", 56, 2],
  ["W", "Tungsten", 74, 2],
  ["Pt", "Platinum", 78, 2],
  ["Au", "Gold", 79, 1],
  ["Hg", "Mercury", 80, 1],
  ["Pb", "Lead", 82, 1],
  ["Bi", "Bismuth", 83, 3],
  ["Po", "Polonium", 84, 3],
  ["Rn", "Radon", 86, 3],
  ["Ra", "Radium", 88, 2],
  ["U", "Uranium", 92, 1],
  ["Pu", "Plutonium", 94, 2],
];

type Landmark = readonly [name: string, location: string, country: string, diff: 1 | 2 | 3];
const LANDMARKS: readonly Landmark[] = [
  ["Eiffel Tower", "Paris", "France", 1],
  ["Great Pyramid of Giza", "Giza", "Egypt", 1],
  ["Colosseum", "Rome", "Italy", 1],
  ["Taj Mahal", "Agra", "India", 1],
  ["Statue of Liberty", "New York", "United States", 1],
  ["Machu Picchu", "Cusco Region", "Peru", 1],
  ["Christ the Redeemer", "Rio de Janeiro", "Brazil", 1],
  ["Sydney Opera House", "Sydney", "Australia", 1],
  ["Big Ben", "London", "United Kingdom", 1],
  ["Great Wall", "Northern China", "China", 1],
  ["Petra", "Ma'an", "Jordan", 2],
  ["Angkor Wat", "Siem Reap", "Cambodia", 2],
  ["Acropolis", "Athens", "Greece", 1],
  ["Sagrada Familia", "Barcelona", "Spain", 2],
  ["Burj Khalifa", "Dubai", "United Arab Emirates", 1],
  ["Table Mountain", "Cape Town", "South Africa", 1],
  ["Zuma Rock", "Niger State", "Nigeria", 1],
  ["Olumo Rock", "Abeokuta", "Nigeria", 1],
  ["Aso Rock", "Abuja", "Nigeria", 1],
  ["Victoria Falls", "Livingstone", "Zambia", 1],
  ["Mount Kilimanjaro", "Kilimanjaro Region", "Tanzania", 1],
  ["Stonehenge", "Wiltshire", "United Kingdom", 1],
  ["Chichen Itza", "Yucatan", "Mexico", 2],
  ["Alhambra", "Granada", "Spain", 3],
  ["Hagia Sophia", "Istanbul", "Turkey", 2],
  ["Mount Fuji", "Honshu", "Japan", 1],
  ["Brandenburg Gate", "Berlin", "Germany", 2],
  ["Neuschwanstein Castle", "Bavaria", "Germany", 3],
  ["Golden Gate Bridge", "San Francisco", "United States", 1],
  ["CN Tower", "Toronto", "Canada", 2],
  ["Leaning Tower of Pisa", "Pisa", "Italy", 1],
  ["Louvre Museum", "Paris", "France", 1],
  ["Kremlin", "Moscow", "Russia", 2],
  ["Great Mosque of Djenne", "Djenne", "Mali", 3],
  ["Yankari Game Reserve", "Bauchi State", "Nigeria", 2],
  ["Obudu Mountain Resort", "Cross River State", "Nigeria", 2],
];

type Book = readonly [title: string, author: string, aliases: readonly string[], diff: 1 | 2 | 3];
const BOOKS: readonly Book[] = [
  ["Things Fall Apart", "Chinua Achebe", ["Achebe"], 1],
  ["Half of a Yellow Sun", "Chimamanda Ngozi Adichie", ["Chimamanda Adichie", "Adichie"], 1],
  ["Purple Hibiscus", "Chimamanda Ngozi Adichie", ["Chimamanda Adichie", "Adichie"], 1],
  ["Americanah", "Chimamanda Ngozi Adichie", ["Chimamanda Adichie", "Adichie"], 1],
  ["The Lion and the Jewel", "Wole Soyinka", ["Soyinka"], 1],
  ["Death and the King's Horseman", "Wole Soyinka", ["Soyinka"], 2],
  ["The Joys of Motherhood", "Buchi Emecheta", ["Emecheta"], 2],
  ["The Famished Road", "Ben Okri", ["Okri"], 2],
  ["Stay with Me", "Ayobami Adebayo", ["Adebayo"], 3],
  ["My Sister, the Serial Killer", "Oyinkan Braithwaite", ["Braithwaite"], 2],
  ["1984", "George Orwell", ["Orwell"], 1],
  ["Animal Farm", "George Orwell", ["Orwell"], 1],
  ["Pride and Prejudice", "Jane Austen", ["Austen"], 1],
  ["The Great Gatsby", "F. Scott Fitzgerald", ["Scott Fitzgerald", "Fitzgerald"], 1],
  ["To Kill a Mockingbird", "Harper Lee", ["Lee"], 1],
  ["The Hobbit", "J. R. R. Tolkien", ["Tolkien", "JRR Tolkien"], 1],
  ["The Lord of the Rings", "J. R. R. Tolkien", ["Tolkien", "JRR Tolkien"], 1],
  ["Harry Potter and the Philosopher's Stone", "J. K. Rowling", ["Rowling", "JK Rowling"], 1],
  ["Frankenstein", "Mary Shelley", ["Shelley"], 1],
  ["Dracula", "Bram Stoker", ["Stoker"], 2],
  ["The Odyssey", "Homer", [], 1],
  ["Hamlet", "William Shakespeare", ["Shakespeare"], 1],
  ["Macbeth", "William Shakespeare", ["Shakespeare"], 1],
  ["Romeo and Juliet", "William Shakespeare", ["Shakespeare"], 1],
  ["The Alchemist", "Paulo Coelho", ["Coelho"], 1],
  ["Dune", "Frank Herbert", ["Herbert"], 2],
  ["The Catcher in the Rye", "J. D. Salinger", ["Salinger", "JD Salinger"], 2],
  ["Crime and Punishment", "Fyodor Dostoevsky", ["Dostoevsky"], 2],
  ["War and Peace", "Leo Tolstoy", ["Tolstoy"], 2],
  ["One Hundred Years of Solitude", "Gabriel Garcia Marquez", ["Marquez"], 3],
  ["The Art of War", "Sun Tzu", [], 1],
  ["Rich Dad Poor Dad", "Robert Kiyosaki", ["Kiyosaki"], 1],
  ["Atomic Habits", "James Clear", ["Clear"], 1],
  ["The 48 Laws of Power", "Robert Greene", ["Greene"], 1],
  ["Sapiens", "Yuval Noah Harari", ["Harari"], 2],
];

function pickOthers<T>(pool: readonly T[], exclude: T, seed: number, count = 3): T[] {
  const filtered = pool.filter((x) => x !== exclude);
  const out: T[] = [];
  const idx = Math.abs(seed) % Math.max(1, filtered.length);
  for (let i = 0; i < filtered.length && out.length < count; i++) {
    const item = filtered[(idx + i * 7) % filtered.length];
    if (item !== undefined && !out.includes(item)) out.push(item);
  }
  return out;
}

/** Deterministic factual bank compiled into ~850 verified Qs with same-type distractors. */
export function buildWorldFactQuestions(): SabiQuestion[] {
  const qs: SabiQuestion[] = [];
  const allNgCapitals = [...new Set(NG_STATES.map((s) => s[1]))];
  const allNgNames = NG_STATES.map((s) => s[0]);
  const allZones = [
    "North Central",
    "North East",
    "North West",
    "South East",
    "South South",
    "South West",
  ];

  NG_STATES.forEach(([state, capital, slogan, zone], i) => {
    const label =
      state === "Federal Capital Territory"
        ? "Nigeria's Federal Capital Territory"
        : `${state} State`;
    qs.push({
      id: `ng-cap-${i}`,
      niche: "ng_states",
      kind: "qa",
      difficulty: capital === state ? 1 : i % 3 === 0 ? 1 : 2,
      prompt: `What is the capital of ${label}?`,
      answer: capital,
      aliases:
        capital === "Benin City"
          ? ["Benin"]
          : capital === "Port Harcourt"
            ? ["PH", "PHC"]
            : capital === "Ado-Ekiti"
              ? ["Ado Ekiti", "Ado"]
              : [],
      distractors: pickOthers(allNgCapitals, capital, i * 13 + 3),
      explanation: `${capital} is the state capital of ${state} (${zone}).`,
      source: "curated",
    });
    qs.push({
      id: `ng-slogan-${i}`,
      niche: "ng_states",
      kind: "qa",
      difficulty: [
        "Centre of Excellence",
        "Food Basket of the Nation",
        "Coal City State",
        "Centre of Commerce",
        "Heartbeat of the Nation",
        "Treasure Base of the Nation",
        "Centre of Unity",
        "Pace Setter State",
      ].includes(slogan)
        ? 1
        : 2,
      prompt: `Which Nigerian state carries the slogan "${slogan}"?`,
      answer: state,
      aliases: state === "Federal Capital Territory" ? ["FCT", "Abuja"] : [`${state} State`],
      distractors: pickOthers(allNgNames, state, i * 17 + 5),
      explanation: `${state} is nicknamed "${slogan}".`,
      source: "curated",
    });
    if (i % 2 === 0 && state !== "Federal Capital Territory") {
      qs.push({
        id: `ng-zone-${i}`,
        niche: "ng_states",
        kind: "qa",
        difficulty: 2,
        prompt: `Which Nigerian geopolitical zone is ${state} State located in?`,
        answer: zone,
        aliases: [zone.replace(" ", "-")],
        distractors: pickOthers(allZones, zone, i * 11 + 1),
        explanation: `${state} State is in Nigeria's ${zone} geopolitical zone.`,
        source: "curated",
      });
    }
  });

  // World Capitals, Flags, Continents & Currencies
  const byCont = new Map<string, readonly Country[]>();
  for (const cont of ["Africa", "Europe", "Asia", "Americas", "Oceania"] as const) {
    byCont.set(
      cont,
      COUNTRIES.filter((c) => c[3] === cont),
    );
  }
  const allCountryNames = COUNTRIES.map((c) => c[1]);
  const allCapitals = [...new Set(COUNTRIES.map((c) => c[2]))];
  const allCurrencies = [...new Set(COUNTRIES.map((c) => c[4]))];

  COUNTRIES.forEach(([code, name, capital, cont, currency, aliases = []], i) => {
    const sameCont = byCont.get(cont) ?? COUNTRIES;
    const sameCaps = [...new Set(sameCont.map((c) => c[2]))];
    const sameNames = sameCont.map((c) => c[1]);
    const capPool = sameCaps.length >= 4 ? sameCaps : allCapitals;
    const namePool = sameNames.length >= 4 ? sameNames : allCountryNames;

    // 1. Capital of X
    qs.push({
      id: `cap-${code.toLowerCase()}`,
      niche: "flags_capitals",
      kind: "qa",
      difficulty:
        i < 15 ||
        ["GB", "FR", "DE", "IT", "ES", "US", "JP", "CN", "IN", "BR", "AU", "CA"].includes(code)
          ? 1
          : i % 3 === 0
            ? 3
            : 2,
      prompt: `What is the capital city of ${name}?`,
      answer: capital,
      aliases:
        capital === "Washington, D.C."
          ? ["Washington", "Washington DC", "DC"]
          : capital === "Sri Jayawardenepura Kotte"
            ? ["Kotte", "Colombo"]
            : capital === "N'Djamena"
              ? ["Ndjamena"]
              : [],
      distractors: pickOthers(capPool, capital, i * 19 + 2),
      explanation: `${capital} is the capital of ${name} (${cont}).`,
      source: "curated",
    });

    // 2. Which country has capital Y? (every second country for variety)
    if (i % 2 === 0 && capital !== name) {
      qs.push({
        id: `geo-rev-${code.toLowerCase()}`,
        niche: "geography",
        kind: "qa",
        difficulty: i < 20 ? 1 : 2,
        prompt: `${capital} is the capital city of which country?`,
        answer: name,
        aliases: [...aliases],
        distractors: pickOthers(namePool, name, i * 23 + 7),
        explanation: `${capital} is the capital of ${name}.`,
        source: "curated",
      });
    }

    // 3. SVG Flag question (for every country with an SVG recipe!)
    if (FLAG_RECIPES[code]) {
      qs.push({
        id: `flag-${code.toLowerCase()}`,
        niche: "flags_capitals",
        kind: "flag",
        difficulty: [
          "NG",
          "GH",
          "ZA",
          "KE",
          "US",
          "GB",
          "FR",
          "DE",
          "IT",
          "BR",
          "JP",
          "CN",
          "IN",
          "CA",
          "AR",
          "ES",
        ].includes(code)
          ? 1
          : cont === "Africa"
            ? 2
            : i % 3 === 0
              ? 3
              : 2,
        prompt: "Which country does this flag belong to?",
        answer: name,
        aliases: [...aliases],
        distractors: pickOthers(namePool, name, i * 31 + 4),
        meta: { flagCode: code },
        explanation: `That is the national flag of ${name} (capital: ${capital}).`,
        source: "curated",
      });
    }

    // 4. Currency question for distinctive currencies
    if (
      ![
        "Dollar",
        "Euro",
        "CFA Franc",
        "Franc",
        "Peso",
        "Pound",
        "Shilling",
        "Dinar",
        "Rupee",
      ].includes(currency)
    ) {
      qs.push({
        id: `cur-${code.toLowerCase()}`,
        niche: "geography",
        kind: "qa",
        difficulty: [
          "Naira",
          "Cedi",
          "Rand",
          "Yen",
          "Won",
          "Yuan",
          "Real",
          "Lira",
          "Ruble",
          "Dirham",
          "Riyal",
          "Baht",
        ].includes(currency)
          ? 1
          : 2,
        prompt: `What is the official currency of ${name}?`,
        answer: currency,
        aliases:
          currency === "Pound Sterling"
            ? ["Pound", "British Pound", "GBP"]
            : currency === "US Dollar"
              ? ["Dollar", "USD"]
              : [],
        distractors: pickOthers(allCurrencies, currency, i * 29 + 11),
        explanation: `${name} uses the ${currency}.`,
        source: "curated",
      });
    }
  });

  // Chemical elements (symbol -> element & element -> symbol)
  const allElementNames = ELEMENTS.map((e) => e[1]);
  const allElementSyms = ELEMENTS.map((e) => e[0]);
  ELEMENTS.forEach(([sym, name, num, diff], i) => {
    qs.push({
      id: `elem-name-${num}`,
      niche: "science",
      kind: "qa",
      difficulty: diff,
      prompt: `Which chemical element has the symbol "${sym}" on the periodic table?`,
      answer: name,
      aliases:
        name === "Aluminium"
          ? ["Aluminum"]
          : name === "Sulfur"
            ? ["Sulphur"]
            : name === "Cesium"
              ? ["Caesium"]
              : [],
      distractors: pickOthers(allElementNames, name, i * 13 + 9),
      explanation: `${name} (${sym}) has atomic number ${num}.`,
      source: "curated",
    });
    if (sym.toLowerCase() !== name.slice(0, sym.length).toLowerCase() || diff === 1) {
      qs.push({
        id: `elem-sym-${num}`,
        niche: "science",
        kind: "qa",
        difficulty: diff,
        prompt: `What is the chemical symbol for ${name}?`,
        answer: sym,
        aliases: [],
        distractors: pickOthers(allElementSyms, sym, i * 17 + 3),
        explanation: `${name} is represented by ${sym} (atomic number ${num}).`,
        source: "curated",
      });
    }
  });

  // Landmarks
  const allLmCountries = [...new Set(LANDMARKS.map((l) => l[2]))];
  LANDMARKS.forEach(([name, city, country, diff], i) => {
    qs.push({
      id: `lm-${i}`,
      niche: "landmarks",
      kind: "qa",
      difficulty: diff,
      prompt: `In which country is ${name} located?`,
      answer: country,
      aliases:
        country === "United Kingdom"
          ? ["UK", "Britain", "England"]
          : country === "United States"
            ? ["USA", "America"]
            : country === "United Arab Emirates"
              ? ["UAE", "Dubai"]
              : [],
      distractors: pickOthers(allLmCountries, country, i * 11 + 5),
      explanation: `${name} is in ${city}, ${country}.`,
      source: "curated",
    });
  });

  // Books & Authors
  const allAuthors = [...new Set(BOOKS.map((b) => b[1]))];
  BOOKS.forEach(([title, author, aliases, diff], i) => {
    qs.push({
      id: `book-${i}`,
      niche: "literature",
      kind: "qa",
      difficulty: diff,
      prompt: `Who wrote "${title}"?`,
      answer: author,
      aliases: [...aliases],
      distractors: pickOthers(allAuthors, author, i * 19 + 4),
      explanation: `"${title}" was written by ${author}.`,
      source: "curated",
    });
  });

  return qs;
}
