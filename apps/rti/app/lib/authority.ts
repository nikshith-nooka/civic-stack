import type { Hit } from "@civic/search";

/**
 * Problem → public authority. A hand-written table first, then BM25 keyword
 * search over the names in data/public-authorities.json (rtionline.gov.in).
 * Every name below must appear verbatim in that file (authority.test.ts).
 */

export const ACKNOWLEDGEMENT =
  "Source: RTI Online, Department of Personnel and Training, Government of India (rtionline.gov.in)";

export const STATE_MESSAGE =
  "This is usually a State Government matter; file with the State's PIO, not on rtionline.";

export type Suggestion =
  | { kind: "central"; name: string; source: "table" | "search" }
  | { kind: "state"; message: string };

const STATE = "STATE";

// Order matters: specific rules come before general ones. English terms match
// at word starts; Hindi/Telugu terms match anywhere (no \b for Indic scripts).
export const RULES: [RegExp, string[]][] = [
  // State matters
  [/\b(ration card|pds|fair price shop)|राशन|రేషన్/i, [STATE]],
  [
    /\b(land record|mutation|patta|khata|registry|tahsil|tehsil|revenue office)|ज़मीन|जमीन|खसरा|భూమి|పట్టా/i,
    [STATE],
  ],
  [
    /\b(birth certificate|death certificate|caste certificate|income certificate|domicile)|जन्म प्रमाण|జనన ధృవ/i,
    [STATE],
  ],
  [/\b(driving licen[cs]e|rto|vehicle registration)|ड्राइविंग/i, [STATE]],
  [/\b(electricity|discom|power cut)|बिजली|కరెంటు|విద్యుత్/i, [STATE]],
  [
    /\b(municipal|pothole|garbage|water supply|drainage|panchayat)|नगर निगम|पंचायत|పంచాయతీ/i,
    [STATE],
  ],
  [/\b(mgnrega|nrega|job card)|मनरेगा|ఉపాధి హామీ/i, [STATE]],
  [/\b(old age pension|widow pension)|वृद्धावस्था पेंशन|వృద్ధాప్య/i, [STATE]],
  [/\b(voter id|electoral roll|epic card)|मतदाता|ఓటరు/i, [STATE]],
  [/\b(state government|state govt)/i, [STATE]],

  // Pensions: specific before general
  [
    /\b(defence pension|army pension|ex-?servicem[ae]n|sparsh)/i,
    ["Controller General of Defence Accounts (CGDA)"],
  ],
  [
    /\b(eps|employee pension scheme|pf|epf|epfo|provident fund|uan)\b|पीएफ|भविष्य निधि|పీఎఫ్|భవిష్య నిధి/i,
    ["Employees Provident Fund Organisation"],
  ],
  [
    /\b(central government pension|central govt pension|pension)|पेंशन|పెన్షన్/i,
    [
      "Central Pension Accounting Office",
      "Department of Pensions & Pensioners Welfare",
    ],
  ],

  [
    /\bpassport|पासपोर्ट|పాస్పోర్ట్/i,
    ["MEA - Consular, Passport & Visa Division (CPV)"],
  ],
  [
    /\b(income tax|itr)|आयकर|इनकम टैक्स|ఆదాయపు పన్ను|ఇన్కమ్ టాక్స్/i,
    ["Central Board of Direct Taxes"],
  ],
  [
    /\b(aadhaa?r|uidai)|आधार|ఆధార్/i,
    ["Unique Identification Authority of India"],
  ],
  [/\b(railway recruitment|rrb|group d|ntpc)/i, ["Ministry of Railways"]],
  [
    /\b(irctc|train ticket|railway ticket|ticket refund|tatkal|e-?ticket)|रेल टिकट|రైల్వే టికెట్/i,
    ["Indian Railway Catering & Tourism Corpn .Ltd."],
  ],
  [/\b(railway|train)|रेलवे|రైల్వే/i, ["Ministry of Railways"]],
  [
    /\b(post office|speed post|postal|india post|ppf|registered post|money order)|डाक|पोस्ट ऑफिस|పోస్టాఫీసు|తపాలా/i,
    ["Department of Posts"],
  ],
  [/\bcbse\b/i, ["Central Board of Secondary Education"]],
  [/\b(neet|jee|cuet|ugc net|nta)\b/i, ["National Testing Agency"]],
  [
    /\b(nhai|toll|fastag|national highway)/i,
    ["National Highways Authority of India (NHAI)"],
  ],

  // LPG: the oil company behind the brand, else the ministry
  [/\bindane/i, ["Indian Oil Corporation Limited (IOCL)"]],
  [/\bbharat ?gas/i, ["Bharat Petroleum Corporation Limited (BPCL)"]],
  [/\bhp ?gas/i, ["Hindustan Petroleum Corporation Limited (HPCL)"]],
  [
    /\b(lpg|gas cylinder|gas subsidy|ujjwala)|गैस|సిలిండర్|గ్యాస్/i,
    ["Ministry of Petroleum & Natural Gas"],
  ],

  // Scholarships: the scheme's ministry holds the payment records.
  [
    /\bminority scholarship|\bminority\b.*scholarship/i,
    ["Ministry of Minority Affairs"],
  ],
  [
    /\bscholarship|छात्रवृत्ति|స్కాలర్షిప్|ఉపకార వేతన/i,
    [
      "Department of Higher Education",
      "Ministry of Minority Affairs",
      "Ministry of Social Justice & Empowerment",
    ],
  ],

  // Public sector banks; SBI is filed with its corporate centre
  [/\b(sbi|state bank of india)\b/i, ["SBI - Corporate Centre"]],
  [/\bpunjab national bank|\bpnb\b/i, ["Punjab National Bank"]],
  [/\bbank of baroda\b/i, ["Bank of Baroda"]],
  [/\bcanara bank\b/i, ["Canara Bank"]],
  [/\bunion bank\b/i, ["Union Bank of India"]],
  [/\bbank of india\b/i, ["Bank of India"]],
  [/\bindian overseas bank\b|\biob\b/i, ["Indian Overseas Bank"]],
  [/\bindian bank\b/i, ["Indian Bank"]],
  [/\bcentral bank of india\b/i, ["Central Bank of India"]],
  [/\buco bank\b/i, ["UCO Bank"]],
  [/\bbank of maharashtra\b/i, ["Bank of Maharashtra"]],
  [/\bpunjab (&|and) sind bank\b/i, ["Punjab & Sind Bank"]],
  // Private banks are not public authorities; RBI regulates them.
  [
    /\b(hdfc|icici|axis bank|kotak|yes bank|bank ombudsman|rbi)\b/i,
    ["Reserve Bank of India"],
  ],

  [
    /\b(esic|esi card|esi hospital)\b/i,
    ["Employees State Insurance Corporation"],
  ],
  [/\bcghs\b/i, ["Department of Health & Family Welfare"]],
  [/\b(ssc|staff selection)\b/i, ["Staff Selection Commission - HQ"]],
  [/\bupsc\b/i, ["Union Public Service Commission"]],
  [/\b(kendriya vidyalaya|kvs)\b/i, ["Kendriya Vidyalaya Sangathan"]],
  [/\b(navodaya|jnv)\b/i, ["Navodaya Vidyalaya Samiti"]],
  [/\bignou\b/i, ["Indira Gandhi National Open University (IGNOU)"]],
  [/\b(hallmark|isi mark|bis)\b/i, ["Bureau of Indian Standards(HQs)"]],
  [/\b(airline|flight|dgca)\b/i, ["Director General of Civil Aviation"]],
  [/\bairport/i, ["Airports Authority of India"]],
  [
    /\b(mobile number|sim card|telecom|spam calls?)\b/i,
    ["Department of Telecommunications"],
  ],
  [
    /\b(central university|university admission)/i,
    ["Department of Higher Education"],
  ],
];

/** Lowercases and drops zero-width joiners, which Indic keyboards insert unevenly. */
function clean(text: string): string {
  return text.replace(/[\u200c\u200d]/g, "").toLowerCase();
}

/** Table answers for a problem, most specific rule first. "STATE" marks a state matter. */
export function fromTable(problem: string): string[] {
  const text = clean(problem);
  const out: string[] = [];
  for (const [re, names] of RULES) {
    if (re.test(text)) for (const n of names) if (!out.includes(n)) out.push(n);
  }
  return out;
}

// Words too common in names or problems to help BM25.
const STOPWORDS = new Set(
  "a an and are by for from has have i in is it its me my not of on or the to was with no yet after before under".split(
    " ",
  ),
);

export function words(text: string): string[] {
  return (clean(text).match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).filter(
    (w) => !STOPWORDS.has(w),
  );
}

/**
 * Up to k suggestions. A state matter is answered with {@link STATE_MESSAGE}
 * alone. Otherwise: table rules, then authorities the problem names outright
 * (every word of the name appears in it), then other search hits.
 * `find` searches the authority names (Hit.text = name), e.g. @civic/search
 * keyword() or search() over an FTS5 table made with schema(). It is not
 * called when the table already gives k answers.
 */
export async function findAuthority(
  problem: string,
  find: (query: string) => Promise<Hit[]>,
  k = 3,
): Promise<Suggestion[]> {
  const fromRules = fromTable(problem);
  if (fromRules[0] === STATE)
    return [{ kind: "state", message: STATE_MESSAGE }];

  const query = words(problem);
  const hits =
    query.length && fromRules.length < k ? await find(query.join(" ")) : [];
  const said = new Set(query);
  const named = hits.filter((h) => {
    const w = words(h.text);
    return w.length > 0 && w.every((x) => said.has(x));
  });

  const out: Suggestion[] = [];
  const add = (name: string, source: "table" | "search") => {
    if (
      name !== STATE &&
      !out.some((s) => s.kind === "central" && s.name === name)
    )
      out.push({ kind: "central", name, source });
  };
  for (const n of fromRules) add(n, "table");
  for (const h of named) add(h.text, "search");
  for (const h of hits) add(h.text, "search");
  return out.slice(0, k);
}
