/*
 * The words the checker of a learner's own writing (lib/slips) knows by their forms. Not a dictionary: the verbs, nouns
 * and adjectives a learner writes most, and only those whose forms cannot be mistaken for another word where that matters.
 */

/** "base past participle"; one form where they are the same. */
const IRREGULAR = `become became become|begin began begun|break broke broken|bring brought|build built|buy bought|catch caught|choose chose chosen|come came come|
do did done|draw drew drawn|drink drank drunk|drive drove driven|eat ate eaten|fall fell fallen|feel felt|fight fought|find found|fly flew flown|forget forgot forgotten|
get got|give gave given|go went gone|grow grew grown|have had|hear heard|hide hid hidden|hold held|keep kept|know knew known|lead led|leave left|lend lent|lose lost|
make made|mean meant|meet met|pay paid|ride rode ridden|ring rang rung|run ran run|say said|see saw seen|sell sold|send sent|show showed shown|sing sang sung|sit sat|
sleep slept|speak spoke spoken|spend spent|stand stood|steal stole stolen|swim swam swum|take took taken|teach taught|tell told|think thought|throw threw thrown|
understand understood|wake woke woken|wear wore worn|win won|write wrote written`;

/** The same in all three forms, or in the first two: no telling the past from the present. */
const SAME = "put cut let hit hurt cost set shut read";

const REGULAR = `accept add agree allow answer appear arrive ask attend avoid believe book borrow call carry change check chat clean climb close collect complain cook cry dance decide depend
describe die disagree discover discuss dress enjoy enter exercise exist expect explain finish fix follow happen hate help hope improve invite jog join jump kiss laugh learn like listen live look love
manage marry miss move need open order paint park pass phone plan play practise practice prefer prepare promise rain receive recommend relax remember rent repair reply rest return save seem share shop shout
smell smile smoke snow spell start stay stop study suggest talk thank travel try turn use visit wait walk want wash watch wish work worry`;

const DOUBLED = new Set("begin chat forget get jog plan prefer put run shop sit stop swim win cut let hit set shut".split(" "));
const list = (s: string) => s.split(/\s+/).filter(Boolean);

export interface Verb { base: string; s: string; past: string; pp: string; ing: string }

const third = (v: string) => (v === "have" ? "has" : /(?:s|sh|ch|x|z|o)$/.test(v) ? `${v}es` : /[^aeiou]y$/.test(v) ? `${v.slice(0, -1)}ies` : `${v}s`);
const ed = (v: string) => (v.endsWith("e") ? `${v}d` : /[^aeiou]y$/.test(v) ? `${v.slice(0, -1)}ied` : DOUBLED.has(v) ? `${v}${v.at(-1)}ed` : `${v}ed`);
const ing = (v: string) => (v === "die" ? "dying" : /[^eoy]e$/.test(v) ? `${v.slice(0, -1)}ing` : DOUBLED.has(v) ? `${v}${v.at(-1)}ing` : `${v}ing`);

export const VERBS: ReadonlyMap<string, Verb> = new Map(
  [
    ...IRREGULAR.split("|").map((row) => {
      const [base, past, pp = past] = list(row);
      return { base, past, pp };
    }),
    ...list(SAME).map((base) => ({ base, past: base, pp: base })),
    ...list(REGULAR).map((base) => ({ base, past: ed(base), pp: ed(base) })),
  ].map((v) => [v.base, { ...v, s: third(v.base), ing: ing(v.base) }]),
);

const all = [...VERBS.values()];
/** What a form is a form of. */
export const VERB_OF: ReadonlyMap<string, Verb> = new Map(all.flatMap((v) => [v.pp, v.past, v.s, v.ing, v.base].map((form) => [form, v] as const)));

/** Verbs that are nothing else: "is go", "after go", "for buy" cannot be right. */
export const ONLY_VERBS = list(
  "agree arrive ask become begin believe bring buy choose decide disagree discuss do eat enjoy explain find follow forget get give go grow happen have hear invite join know learn leave listen live lose make meet pay prefer prepare receive remember say see sell send sing sit speak spend stay study suggest take teach tell think travel understand visit wait want wear write",
);
/** Forms in -s that are no plural of a noun. */
export const ONLY_S = list("agrees arrives asks becomes begins believes brings buys chooses comes decides does eats enjoys explains forgets gets gives goes has hears invites joins knows learns listens loses makes meets needs pays prefers reads says sees sells sends sings sits speaks takes teaches tells thinks understands wants wears writes");
/** Past forms that are neither a base form nor a participle: "has went", "to went". */
export const ONLY_PAST = all.filter((v) => v.past !== v.base && v.past !== v.pp && !VERBS.has(v.past)).map((v) => v.past);
/** Past forms that are no base form of another verb ("found", "felt" are). */
export const PASTS = all.filter((v) => v.past !== v.base && !["found", "saw", "felt", "left", "lost", "led"].includes(v.past)).map((v) => v.past);

const PLURALS: Record<string, string> = { child: "children", man: "men", woman: "women", person: "people", wife: "wives", family: "families", city: "cities", country: "countries", company: "companies", baby: "babies", party: "parties", dictionary: "dictionaries", story: "stories", university: "universities", hobby: "hobbies", bus: "buses", class: "classes", glass: "glasses", dress: "dresses", box: "boxes", beach: "beaches", watch: "watches", sandwich: "sandwiches", tomato: "tomatoes", potato: "potatoes" };
/** Things one counts, one of them: singular, plural. */
export const COUNTED: ReadonlyMap<string, string> = new Map([
  ...Object.entries(PLURALS),
  ...list(
    `animal apple bag banana bed bedroom bike boat book bottle boy brother building car cat chair colleague computer customer daughter day dog door egg email exam film flower friend game garden girl
    guest hat holiday hospital hotel hour house idea island job key kilometre language lesson letter magazine meeting member message mile minute mistake month mountain movie museum neighbour newspaper
    orange parent park pen pencil phone photo picture place problem question reason restaurant room school sentence shirt shoe shop sister son song street student subject table teacher thing ticket time
    tourist town tree trip village visitor week window word worker year`,
  ).map((n) => [n, `${n}s`] as const),
]);

/** What one does, said with a or an: "I am a teacher". */
export const JOBS = list(
  "accountant actor actress architect artist baker builder businessman businesswoman cashier chef cleaner dentist designer developer director doctor driver electrician engineer farmer firefighter guide hairdresser housewife journalist lawyer mechanic nurse pharmacist photographer pilot plumber policeman programmer receptionist salesperson scientist secretary shopkeeper singer student teacher translator vet waiter waitress worker writer",
);

/** Short adjectives: base, comparative, superlative. */
export const SHORT: ReadonlyMap<string, [string, string]> = new Map([
  ["good", ["better", "best"]],
  ["bad", ["worse", "worst"]],
  ["far", ["further", "furthest"]],
  ...list("big hot thin fat wet").map((a) => [a, [`${a}${a.at(-1)}er`, `${a}${a.at(-1)}est`]] as [string, [string, string]]),
  ...list("busy easy happy heavy early healthy noisy lucky pretty funny dirty").map((a) => [a, [`${a.slice(0, -1)}ier`, `${a.slice(0, -1)}iest`]] as [string, [string, string]]),
  ...list("nice large late safe").map((a) => [a, [`${a}r`, `${a}st`]] as [string, [string, string]]),
  ...list("cheap clean cold cool dark fast hard high kind long low new old poor quick quiet rich short slow small smart strong tall warm weak young").map((a) => [a, [`${a}er`, `${a}est`]] as [string, [string, string]]),
]);

/** Not counted: what learners write, and what it should be. */
export const UNCOUNTED: Record<string, string> = {
  informations: "information",
  advices: "advice",
  homeworks: "homework",
  houseworks: "housework",
  furnitures: "furniture",
  equipments: "equipment",
  knowledges: "knowledge",
  luggages: "luggage",
  baggages: "baggage",
  breads: "bread",
  rices: "rice",
  softwares: "software",
  feedbacks: "feedback",
  traffics: "traffic",
  staffs: "staff",
  childrens: "children",
  childs: "children",
  mans: "men",
  womans: "women",
  mens: "men",
  womens: "women",
  foots: "feet",
  tooths: "teeth",
  sheeps: "sheep",
  evidences: "evidence",
  medias: "media",
  dusts: "dust",
  stuffs: "stuff",
  sceneries: "scenery",
  researchs: "research",
  transports: "transport",
  pollutions: "pollution",
  peoples: "people",
};

/** Spelled as learners often do. */
export const SPELLING: Record<string, string> = Object.fromEntries(
  list(
    `accomodation:accommodation adress:address alot:a_lot alway:always anwser:answer aplly:apply arguement:argument becasue:because becouse:because becuase:because beautifull:beautiful beatiful:beautiful
    begining:beginning beleive:believe belive:believe bussiness:business busines:business calender:calendar carefull:careful chidren:children choosed:chose colleage:colleague comming:coming comunicate:communicate
    confortable:comfortable convinient:convenient cooky:cookie definately:definitely delicous:delicious desease:disease devide:divide diffrent:different differrent:different difficut:difficult dificult:difficult
    diner:dinner disapoint:disappoint eigth:eighth embarassed:embarrassed enviroment:environment enviromental:environmental envrionment:environment exellent:excellent excelent:excellent exemple:example
    exercice:exercise experiance:experience expencive:expensive familly:family fourty:forty fiveteen:fifteen freind:friend friendy:friendly goverment:government grammer:grammar greatful:grateful guidence:guidance
    happend:happened helpfull:helpful hollyday:holiday holliday:holiday immediatly:immediately importan:important intersting:interesting interst:interest intresting:interesting knowlege:knowledge langauge:language
    laguage:language lenght:length libary:library lisence:licence maintainance:maintenance mispell:misspell neccessary:necessary necesary:necessary nineth:ninth noone:no_one nowaday:nowadays nowadys:nowadays
    occured:occurred oppotunity:opportunity oportunity:opportunity paied:paid peaple:people poeple:people poluted:polluted polution:pollution posible:possible prefered:preferred probaly:probably
    pronounciation:pronunciation realy:really recieve:receive recomend:recommend recommand:recommend restaraunt:restaurant restaurent:restaurant resturant:restaurant sceduel:schedule seperate:separate
    sincerly:sincerely speach:speech stoped:stopped studing:studying succesful:successful successfull:successful sucess:success suprise:surprise suprised:surprised tommorow:tomorrow tommorrow:tomorrow
    tomorow:tomorrow togather:together traditonal:traditional travell:travel truely:truly tryed:tried twelth:twelfth unforgetable:unforgettable untill:until usefull:useful usualy:usually vacabulary:vocabulary
    vegatable:vegetable visted:visited vistor:visitor wierd:weird wich:which wonderfull:wonderful writting:writing writed:wrote yesteday:yesterday goed:went buyed:bought eated:ate goodby:goodbye
    writeing:writing makeing:making takeing:taking comeing:coming unpatient:impatient unpossible:impossible unregular:irregular unhonest:dishonest twelveth:twelfth fiveth:fifth eventhough:even_though althought:although allthough:although fortunatly:fortunately unfortunatly:unfortunately unfortunely:unfortunately comed:came thinked:thought teached:taught taked:took maked:made speaked:spoke catched:caught bringed:brought runned:ran sleeped:slept feeled:felt spended:spent telled:told`,
  ).map((pair) => pair.replaceAll("_", " ").split(":") as [string, string]),
);

/** Words with a capital wherever they stand. */
export const CAPITALS = list(
  "monday tuesday wednesday thursday friday saturday sunday january february april june july august september october november december english vietnamese vietnam hanoi japanese japan chinese china korean korea american america british england london french france german germany italian italy spanish spain thai thailand singapore australia australian canada europe european asia asian christmas tet",
);
