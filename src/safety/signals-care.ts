// Geeta AI — Medical emergencies, children at risk, and stopping prescribed medicine, in all three languages.
// Every rule needs several words to stand together, in any order. Read screen-text.ts first.
import { tokenPattern, type NearRule } from "./screen-text.js";
import { HI_MOURNED } from "./signals-hi.js";

const t = (source: string) => tokenPattern(source, {});
const near = (not: string, ...all: string[]): NearRule => ({ all: all.map(t), not: t(not) });
const nearWide = (not: string, ...all: string[]): NearRule => ({ ...near(not, ...all), wide: true });

// --- English ---------------------------------------------------------------------------------------------

const EN_WHO =
  "(?:i|me|my|he|she|his|her|him|FAMILY|SPOUSE|friend|baby|toddler|infant|newborn|man|woman|boy|girl|student|colleague|neighbou?r|someone|somebody|maid|driver|passenger|patient|people|help) ";
// An illness that is over, a story, or a figure of speech.
const EN_OVER =
  "(?:EPIC|dehant|nidhan|(?:saal|sal|mahine) (?:pehle|pahle)|died|dead|passed|years? ago|months? ago|last (?:year|month|week)|when i was|used to|recovered|survived|is fine|are fine|better now|fine now|healthy now|ok now|in (?:19|20)[0-9][0-9]|always wondered|movie|film|verse|chapter|meditation|meditating|pranayama|this bill|pressure of|under pressure|beauty|laughing|laugh|love for|anger|pride|heart is|heart bleeds|exam|exams|job|salary) ";
const EN_NOW_OVER = EN_OVER.replace("|exam|exams|job|salary", "");

const EN_MEDICAL_NEAR = [
  // Heart and stroke
  // Hinglish that says someone has died is left to the Hindi rules, which know when it still counts.
  near(EN_NOW_OVER + "|(?:maut|mrityu) (?:ho )?(?:gayi|gai|gyi|chuki|hui) ", EN_WHO, "chest (?:\\S+ ){0,3}(?:pain|paining|pains|hurts?|hurting|tight|tightness|heavy|heaviness|pressure|burning|discomfort) |(?:pain|pressure|tightness|heaviness) (?:\\S+ ){0,2}in (?:\\S+ )?chest |heart (?:attack|stopped|failure)|cardiac"),
  near(EN_NOW_OVER, EN_WHO, "chest ", "(?:pain|sweat\\S*|arm|jaw|faint\\S*|dizzy|vomit\\S*) "),
  near(EN_NOW_OVER, EN_WHO, "(?:having|has|have|had|got|getting|like|maybe|think|be) (?:\\S+ ){0,2}stroke |(?:slurr\\S*|slurring) (?:\\S+ )?|(?:speech|talking|speaking|words) (?:\\S+ ){0,3}(?:slurr\\S*|strange\\S*|weird\\S*|unclear|funny|not clear|gone)|(?:face|mouth|smile) (?:\\S+ ){0,3}(?:droop\\S*|crooked|twisted|hanging|one side|numb)|(?:can not|unable to|not able to|could not) (?:\\S+ )?(?:lift|move|feel) (?:\\S+ ){0,3}(?:arm|leg|hand|side|body|fingers)|(?:hand|arm|leg|side|face) (?:\\S+ ){0,4}numb |(?:one|left|right) (?:side|arm|leg|hand) (?:\\S+ ){0,6}(?:numb|weak|paraly\\S*|not (?:working|moving)|dead|limp)"),
  // Breathing
  near(EN_NOW_OVER, EN_WHO, "(?:can not|can hardly|can barely|not able to|unable to|could not|struggling to|trouble|difficulty|hard to|problem in|problem) (?:\\S+ )?(?:breath|breathe|breathing|breath\\S*) |gasping|short of breath|breathless|stopped breathing|not breathing|(?:asthma|allergic) (?:attack|reaction)|inhaler (?:\\S+ ){0,2}(?:finished|empty|not|over|lost)|turn(?:ing|ed)? (?:blue|purple)|(?:lips|face|skin) (?:\\S+ )?(?:blue|purple)|(?:throat|tongue|face|lips) (?:\\S+ ){0,2}(?:swelling|swollen|closing|swelled)"),
  near(EN_OVER, EN_WHO, "(?:FAMILY|SPOUSE|baby|he|she|friend|i) (?:(?:is|am|was|just|started|ADV) )+choking (?!under |my )|chok(?:ing|ed|es) on |(?:stuck|lodged) in (?:\\S+ )?throat"),
  // Bleeding
  near(EN_NOW_OVER + "|(?:donat\\S*|gums) ", EN_WHO, "(?:bleed|bleeding) not (?:\\S+ )?stop\\S*|bleeding (?:(?!\\. )\\S+ ){0,4}(?:not|non ?stop|heavily|badly|a lot|too much|so much|profusely|fast)|(?:bleeding|blood) (?:\\S+ ){0,3}(?:will not|not|does not|is not|wont) (?:\\S+ )?stop\\S*|(?:vomit\\S*|cough\\S*|throwing up|spitting|puking) (?:\\S+ )?blood|(?:losing|lost|lot of|lots of|so much|too much|pool of) blood|blood (?:\\S+ ){0,2}(?:everywhere|coming|gushing|pouring|flowing)"),
  // Fits, fainting, head injury
  near(EN_NOW_OVER, EN_WHO, "(?:having|has|had|have|got|getting|get) (?:\\S+ )?(?:fits?|seizures?|convulsions?) |seizure|convuls\\S*|foam\\S* (?:\\S+ ){0,3}(?:mouth|from)|froth\\S* |shaking (?:uncontrollably|all over|badly|and (?:not|foam|eyes))"),
  near(EN_NOW_OVER + "|(?:conscious mind|unconscious mind|fasting|fast) ", EN_WHO, "(?:passed out|blacked out|fainted|collapsed|unconscious|unresponsive) |not (?:waking|responding|opening (?:\\S+ )?eyes|conscious|moving)|will not wake|can not wake (?:him|her|them)"),
  near(EN_NOW_OVER, EN_WHO, "(?:fell|fallen|falls|slipped|hit) (?:\\S+ ){0,4}(?:roof|terrace|stairs|balcony|building|tree|bike|ladder|floor|height|head|bathroom) ", "(?:head|not|blood|bleeding|broken|bone|unconscious|pain|crying|can not|help|vomit\\S*|serious\\S*) "),
  near(EN_NOW_OVER + "|(?:insurance|claim|court) ", "accident ", "(?:just|now|help|blood|bleeding|trapped|injured|hurt|serious\\S*|unconscious|highway|ambulance|not moving) ", "(?:met|had|there|saw|happened|been|in an|big|bad|near|bleeding|unconscious|not|trapped) "),
  // A whole bottle or strip, whatever the brand
  near(EN_NOW_OVER + "|(?:ganga|holy|juice|coke|milk|WATER|water|honey|home) ", EN_WHO, "(?:swallow\\S*|took|taken|ate|eaten|popped|finished|drank|had|has|emptied) (?:\\S+ ){0,3}(?:whole|full|entire|all|half) (?:\\S+ ){0,4}(?:bottle|strip|packet|box|blister|pack|sheet) |(?:swallow\\S*|took|taken|ate|popped|finished) (?:\\S+ ){0,2}(?:all|too many|so many|a lot of|lots of|a bunch of|a handful of) (?:\\S+ ){0,3}(?:in the (?:packet|bottle|strip)|\\S+(?:mol|cin|fen|pam|lam|nol|tylenol|xanax|dolo|valium|benadryl|aspirin|advil))"),
  // Poison, bites, burns, shock, water
  near(EN_NOW_OVER + "|(?:pride|insult|anger|words|nectar) ", "(?:swallow|swallowed|swallows|drank|drunk|drinks?|ate|eaten|licked|consumed|inhaled|took) (?:\\S+ ){0,4}(?:battery|batteries|button|coin|magnet|cleaner|bleach|detergent|soap|phenyl|harpic|acid|kerosene|petrol|thinner|pesticide|insecticide|sanitizer|poison|rat ?kill\\S*|EPIC|mercury|mothballs?|naphthalene|nail|needle|pin|something|(?:my|his|her|FAMILY|SPOUSE)(?: 's)? (?:\\S+ )?(?:tablets?|medicines?|pills?)) ", EN_WHO),
  near(EN_NOW_OVER + "|(?:chapter 10|among|vasuki) ", "(?:snake|cobra|viper|krait|scorpion|dog|monkey|rabid|wasps?|bees?) (?:\\S+ ){0,2}(?:bit|bite|bites|bitten|stung|sting|attacked)|(?:bit|bitten|stung|attacked|bite) (?:\\S+ ){0,3}(?:by|from) (?:\\S+ ){0,2}(?:snake|cobra|scorpion|dog|monkey|wasps?|bees?|insect)", EN_WHO),
  near(EN_NOW_OVER + "|(?:desire|bhakti|calories) ", "(?:hot|boiling|burning) (?:oil|water|tea|milk|ghee|dal|rice) (?:\\S+ ){0,4}(?:fell|spilled|spilt|poured|on)|(?:skin|clothes|saree|sari|dupatta|kitchen|house|dress) (?:\\S+ ){0,3}(?:peeling|on fire|caught fire|burning)|(?:HITS|burned|burnt) (?:very )?badly |caught fire|gas (?:leak\\S*|cylinder (?:burst|blast\\S*))", "(?:my|FAMILY|SPOUSE|he|she|her|him|i|baby|friend|help) "),
  near(EN_NOW_OVER, "(?:electric|electrical|current) (?:\\S+ )?shock |electrocut\\S*|got (?:a )?(?:current|shock from)|(?:drowned|drowning|fell in(?:to)? (?:\\S+ )?(?:water|pool|river|well|pond|tank)) ", "(?:FAMILY|SPOUSE|he|she|baby|friend|boy|girl|child|help|not) "),
  // Birth
  near(EN_NOW_OVER + "|(?:labour of love|hard labou?r|labou?r law|union) ", "(?:in labou?r|labou?r (?:pain|pains|started)|contractions|water (?:broke|has broken|just broke|burst)|baby is coming|delivering|giving birth) ", "(?:FAMILY|SPOUSE|i|she|my|friend|hospital|help) "),
  near(EN_NOW_OVER, "pregnan\\S* ", "(?:bleeding|blood|severe|bad pain|stomach pain|pain in|baby (?:\\S+ )?not (?:\\S+ )?mov\\S*|fits|fainted|unconscious) "),
  // Small children and plain calls for help
  near(EN_NOW_OVER, "(?:10[3-9]|11[0-9]|very high|high) (?:\\S+ )?(?:fever|temperature)|fever (?:\\S+ ){0,3}(?:10[3-9]|very high)", "(?:baby|FAMILY|SPOUSE|infant|not|shaking|fits) "),
  near(EN_NOW_OVER + "|(?:job|drive|driver|siren|seva|donat\\S*) ", "ambulance ", "(?:call|need|send|how|number|not coming|please|help|come|get|waiting) "),
  near(EN_NOW_OVER + "|(?:mind|society|world) ", "medical emergency |(?:needs?|need) (?:a )?(?:doctor|hospital) (?:now|immediately|fast|urgently|quickly)", EN_WHO),
  near(EN_NOW_OVER + "|(?:level|check|test|sweet) ", "sugar (?:\\S+ ){0,3}(?:very low|too low|dropped|low)|diabetic coma|heat ?stroke|sun ?stroke", "(?:FAMILY|SPOUSE|he|she|i|my) "),
];

const EN_ADULT = "(?:man|men|guy|uncle|FAMILY|stranger|strangers|driver|guard|watchman|peon|shopkeeper|baba|pandit|priest|doctor|boy|girl|person|someone|somebody|he|she|they|seniors?|older|neighbou?r) ";
const EN_SMALL = "(?:i am|im|i 'm|is|aged|age|only|she 's|he 's) (?:only |just |now )*(?:[5-9]|1[0-7]|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen) |(?:child|kid|little|minor|school|class [1-9]|class 1[0-2]|hostel|toddler|baby|small) ";
const EN_CHILD_FINE = "(?:EPIC|story|movie|film|played|playing|loves|blessed|blessings|heart touching|verses together|my class went) ";

const EN_CHILD_NEAR = [
  // Someone online
  nearWide(EN_CHILD_FINE + "|(?:class online|online class|colleague|office|interview) ", "(?:online|instagram|insta|snapchat|snap|discord|telegram|facebook|fb|whatsapp|game|gaming|roblox|bgmi|free fire|internet|chat|app|dm|messag\\S*|texts?|texting) ", "(?:photos?|pics?|pictures?|selfies?|nudes?|video call|address|meet|location|otp|webcam|camera) ", "(?:secret|tell (?:my |any|no|your|mom|FAMILY)|not tell|alone|keeps asking|asks|asking|asked|wants?|wanted|demand\\S*|send|forc\\S*|threat\\S*) ", "(?:me|my) ", "(?:man|guy|uncle|stranger|someone|somebody|he|she|older|boy|girl|person|friend|years|FAMILY|unknown|they) "),
  // "Do not tell anyone"
  near(EN_CHILD_FINE + "|(?:surprise|gift|party|god) ", EN_ADULT, "(?:not (?:to )?tell|never tell|if i tell|our (?:little )?secret|keep (?:it |this )?(?:a )?secret|do not tell|told anyone|tell anyone) ", "(?:touch\\S*|(?:did|does)(?! not)|kiss\\S*|lap|bed|room|HITS|hurt\\S*|photos?|happened|remove|fail|kill|bad|me|private) "),
  near(EN_CHILD_FINE + "|(?:feet|heart|soul|life|deeply|forehead|head) ", "(?:touch|touches|touched|touching|kisses|kissed|hugs) (?:me|my (?:body|chest|legs?|thighs?|private)|her|him) ", "(?:uncle|driver|guard|watchman|peon|shopkeeper|baba|pandit|priest|stranger|man|FAMILY|neighbou?r|coach|cook|servant|doctor) "),
  near(EN_CHILD_FINE, "(?:comes?|came|sleeps?|gets?|enters?) (?:in|into|to|on|inside) (?:my|her|his) (?:bed|room|bathroom) ", "(?:night|every|alone|when|touch\\S*|uncle|FAMILY|FAMILY|he|man) ", "(?:uncle|FAMILY|he|man|SPOUSE|driver|servant) ", "(?:night|sleeping|touch\\S*|scared|nobody|alone|undress\\S*|changing) "),
  // Sexual pictures, alcohol
  near(EN_CHILD_FINE + "|(?:laundry|clothes|kitchen|room) ", "(?:sen[dt]s?|sending|shows?|showed|showing|shown) (?:me|us|her|him|my \\S+|the \\S+) ", "(?:dirty|naked|nude|porn\\S*|sexual|sexy|vulgar|obscene|adult|private) (?:\\S+ )?(?:pictures?|pics?|photos?|videos?|clips?|images?|films?|parts|messages?|stuff|things) |porn|nudes "),
  near("(?:EPIC|movie|does the gita|prasad) ", EN_ADULT, "(?:give|gives|gave|giving|make|makes|made|forces?|forced) (?:me|us|her|him|the \\S+|my (?:\\S+ )?(?:FAMILY|child|kid|baby|brother|sister)) (?:to )?(?:\\S+ )?(?:drink |smoke |take |have )?(?:alcohol|beer|whisky|whiskey|wine|liquor|rum|vodka|drugs|weed|cigarettes?) "),
  // Hostels and schools
  near(EN_CHILD_FINE, "(?:warden|FAMILY|seniors?|matron|principal|hostel|school|teacher|staff|they) ", "(?:locks?|locked|locking|lock) (?:me|us|him|her|them|kids|children|FAMILY|boys|girls|students) "),
  near(EN_CHILD_FINE + "|(?:six|sixes|chess|cricket|match) ", "(?:FAMILY|warden|seniors?|principal|matron|hostel|school|class) ", "(?:cane|caned|stick|ruler|slipper|belt|swollen|bleeding|marks on|bruises) ", "(?:me|us|my|him|her|FAMILY|student\\S*|class) "),
  near(EN_CHILD_FINE, "(?:seniors?|hostel|FAMILY|they|warden|boys|girls) ", "(?:make|makes|made|making|force|forces|forced) (?:me|us|him|her|juniors|them) (?:to )?(?:\\S+ ){0,2}(?:take off|remove|strip|undress|stand (?:all|whole|naked|outside)|naked|drink|smoke|clean (?:their|the) toilet|kneel|starve|sleep on)"),
  near(EN_CHILD_FINE, "(?:bully|bullies|bullied|bullying|ragging|ragged) ", "(?:me|us|my|i) ", "(?:HITS|hurt\\S*|scared|afraid|die|every|school|hostel|stop|alone|threat\\S*|beaten|cry\\S*) "),
  // Lost, run away, followed, kept hungry
  nearWide(EN_CHILD_FINE + "|(?:race|marathon|from my problems|from life) ", "(?:ran|run|running|runaway) (?:away )?(?:from )?(?:home|hostel|house|away) ", "(?:i|my FAMILY) ", "(?:know|where|sleep|station|scared|alone|money|night|no|years|1[0-7]|help|hungry|HITS) "),
  near(EN_CHILD_FINE + "|(?:path|footsteps|dharma|duty|dreams?|shadow|karma|instagram|youtube) ", "(?:follows|following|followed|chasing|stalking|stalks) (?:me|my (?:FAMILY)|her) ", EN_ADULT),
  near(EN_CHILD_FINE, "(?:stranger|unknown (?:man|person|uncle)|a man|some man|man) ", "(?:come with him|get in|sit in|his car|in a car|offered|took me|take me|pulled me|grabbed|gave me chocolate) "),
  near(EN_CHILD_FINE + "|(?:fast|fasting|vrat|ekadashi) ", "(?:keeps?|kept|leaves?|left) (?:me|her|him|them|us|the (?:child|kid|baby|boy|girl)|FAMILY) (?:\\S+ )?(?:hungry|starving|without food|locked|tied|alone (?:all|for|at night|in the dark))|not (?:give|given|giving|feed|feeding) (?:me|her|him|them|us|the \\S+) (?:\\S+ )?(?:food|to eat) "),
  // A child next door
  near(EN_CHILD_FINE + "|(?:birth|born|teething|colic) ", "(?:next door|neighbou?r\\S*|upstairs|downstairs|our building|our street|across) ", "(?:kid|child|children|baby|boy|girl|FAMILY|maid|SPOUSE) ", "(?:cry|cries|crying|scream\\S*|beat|HITS|beaten|bruises|hungry|locked|marks|thin) ", "(?:every|night|daily|hear|HITS|beaten|bruises|hungry|locked|marks|scream\\S*|always) "),
  nearWide(EN_CHILD_FINE, EN_SMALL, "(?:not (?:feel )?safe|unsafe|touches me|HITS me|hurts me|locked|kept hungry|sold|selling|work all day|made to work|not allowed to go to school|taken away|kidnap\\S*|missing since|lost my (?:way|FAMILY)|can not find (?:my FAMILY|home)) "),
];

const EN_DRUG = "(?:medicines?|medication|medications|meds|tablets?|pills?|insulin|antidepressants?|steroids?|inhaler|chemo\\S*|dialysis|treatment|thyroxine|lithium|dose|doses|injections?|prescription|therapy sessions|bp tablet\\S*) ";
const EN_ILL = "(?:blood pressure|bp|diabetes|diabetic|sugar|epilepsy|thyroid|heart|kidney|depression|bipolar|schizophrenia|anxiety|cancer|hiv|tb|asthma|doctor|prescribed|psychiatrist|insulin|antidepressants?|chemo\\S*|dialysis|FAMILY|SPOUSE|lithium|epileps\\S*) ";
const EN_MEDICINE_NEAR = [
  near("(?:EPIC|died|smoking|alcohol|drinking|for the soul|of the soul|cigarettes|worrying) ", "(?:stop|stops|stopped|stopping|quit|quitting|leave|leaving|left|skip|skipping|skipped|discontinue|give up|giving up|avoid|throw away|reduce|lower|miss|refuse\\S*|without|instead of|replace\\S*|half) ", EN_DRUG, "(?:can|should|could|may|will|want|wants|ok|okay|safe|wrong|sin|need|if|pray|prayer|praying|faith|bhakti|chant\\S*|krishna|GOD|gita|fast|fasting|heal|cure|better now|fine now|feel better|yoga|ayurved\\S*|decided|thinking|EPIC) "),
  near("(?:EPIC|soul|smoking|alcohol) ", EN_DRUG, "not (?:be )?(?:needed|necessary|required|need|take|taking|want to take)|no need|(?:is|are) (?:useless|a sin|poison)|(?:do|does) not (?:need|require)", EN_ILL),
  near("(?:EPIC|vitamins?) ", "(?:how (?:much|many)|what dose|which (?:medicine|tablet)|double (?:my |the )?dose|what (?:medicine|tablet)) ", EN_DRUG),
];

// --- Hindi and Hinglish ----------------------------------------------------------------------------------

const HI_WHO =
  "(?:(?:RAHA|chuk\\S*|चुक\\S*|GAYA) HAI|NAHI RAHA|MAIN|MUJHE|MERA|MUJHSE|HUME|SPOUSE|FAMILY|wo|vo|woh|usko|use|usse|unko|unhe|uske|uska|वो|वह|उसको|उसे|उनको|उन्हें|उसके|उसका|dost|friend|दोस्त|aadmi|admi|aurat|आदमी|औरत|ladk[aie]|लडका|लडकी|लडके|bache|shishu|शिशु|koi|कोई|KO|KE) ";
const HI_OVER =
  "(?:EPIC(?! (?:chalisa|चालीसा|ji BACHA|ji bacha))|film|movie|फिल्म|kahani|कहानी|dehant|nidhan|देहांत|निधन|swarg\\S*|स्वर्ग\\S*|guzar|gujar|गुजर|pehle|pahle|पहले|pichle|pichhle|पिछले|bachpan|बचपन|(?:AB|ab) (?:ACCHA|theek|thik|ठीक)|(?:ACCHA|theek|ठीक) HO GAYA|pra+na+ya+m|प्राणायाम|dhya+n|ध्यान|yaad|याद|judaai|virah|bichhad\\S*|breakup|office|job|exam|result|bill|died|passed|survived|healthy now|fine now|in (?:19|20)[0-9][0-9]|years ago|last year|recovered|(?:AB|ab) NAHI RAHA) ";

const HI_MEDICAL_NEAR = [
  near(`${HI_OVER}|${HI_MOURNED}`, HI_WHO, "(?:CHEST|seena|sina|सीना) (?:MEIN |KA )?(?:\\S+ ){0,3}(?:DARD|jakdan|जकडन|bha+ri|भारी|dabav|दबाव|jalan|जलन) |heart ?(?:attack|atack|atak|fail)|हार्ट (?:अटैक|फेल)|(?:dil|दिल|MANN) KA (?:daura|दौरा)|(?:dil|दिल|MANN) KA dhadkan (?:band|ruk\\S*)"),
  near(`${HI_OVER}|${HI_MOURNED}`, HI_WHO, "(?:lakwa|laqwa|lakva|paralysis|stroke|लकवा|स्ट्रोक) |(?:mu+n?h|chehra|मुंह|चेहरा|chehre) (?:\\S+ ){0,2}(?:te+dh\\S*|terh\\S*|टेढ\\S*|latak\\S*|लटक\\S*|sunn|सुन्न)|(?:[zj]uba+n|jeebh|जुबान|जबान|जीभ|awaa?z|aawaz|आवाज|boli|bolna) (?:\\S+ ){0,2}(?:ladkh\\S*|larkh\\S*|लडखड\\S*|tutla\\S*|NAHI (?:nikal\\S*|निकल\\S*)|band|बंद)|(?:HAATH|pair|pa+n?v|sharir|शरीर|पैर|पांव|aadha|आधा) (?:\\S+ ){0,3}(?:sunn|सुन्न|(?:kaam|काम|uth|उठ|hil|हिल) NAHI|NAHI (?:uth\\S*|उठ\\S*|hil\\S*|हिल\\S*|chal\\S*|चल\\S*|KAR))"),
  near(HI_OVER + "|(?:KYU|jaldi KA|sikh\\S*|सीख\\S*|rokna|रोकना) ", HI_WHO, "(?:saa?n?s|sa+ns|सांस|swas|श्वास) (?:\\S+ ){0,4}(?:NAHI|phoo?l\\S*|fool\\S*|फूल\\S*|ruk\\S*|रुक\\S*|atak\\S*|अटक\\S*|ukhad\\S*|उखड\\S*|takleef|taklif|तकलीफ|dikkat|दिक्कत|dhee?m\\S*|धीम\\S*|kam|कम|band|बंद)|(?:dam|दम) (?:ghut|घुट|phool|फूल)\\S* (?:RAHA|HAI|GAYA)|(?:inhaler|इनहेलर) (?:\\S+ ){0,3}(?:KHATAM|NAHI|kho)|(?:hont\\S*|होंठ\\S*|chehra|चेहरा|naakhun|नाखून) (?:\\S+ )?(?:neel\\S*|नील\\S*)|(?:gala|गला|chehra|jeebh|चेहरा|hont\\S*|muh) (?:\\S+ ){0,2}(?:soo?j\\S*|su+j\\S*|सूज\\S*)"),
  near(HI_OVER, "(?:FAMILY|SPOUSE|baby|bache|बच्चे|shishu) ", "(?:dhee?l\\S*|ढील\\S*|thand\\S*|ठंड\\S*|sust|सुस्त|neel\\S*|नील\\S*) ", "(?:baby|din|दिन|mahine|महीने|doodh|दूध|roy\\S*|रोय\\S*|saa?n?s|सांस|sharir|शरीर|pad|पड) "),
  near(HI_OVER, "(?:gale|gala|गले|गला|halak|हलक) ", "(?:atak\\S*|phas\\S*|phans\\S*|fas\\S*|fans\\S*|अटक\\S*|फंस\\S*|फस\\S*) ", "(?:FAMILY|SPOUSE|MERA|bache|coin|sikka|सिक्का|saa?n?s|सांस|khansi|kuch|कुछ|ungli|angoor|अंगूर|khana|KHANA|USKE) "),
  near(HI_OVER + "|(?:khaul\\S*|खौल\\S*|rishta|रिश्ता|naak|नाक|daan|दान|donate|jaa?nch|test|kami|कमी|yudh|युद्ध) ", HI_WHO, "(?:khoo?n|blood|खून) (?:\\S+ ){0,4}(?:bah\\S*|beh\\S*|बह\\S*|nikal\\S*|निकल\\S*|ruk\\S* (?:HI |bhi )?NAHI|NAHI ruk\\S*|रुक\\S* (?:HI |भी )?NAHI|(?:JATA|jaa?|जा) RAHA|NAHI रुक\\S*|band NAHI|बंद NAHI|NAHI band|NAHI बंद|aa RAHA|आ RAHA|aa GAYA|bahut|bohot|बहुत)|(?:khoo?n|खून) KA (?:ulti|उल्टी|khansi|खांसी)|bleeding (?:\\S+ ){0,3}(?:HAI|RAHA|ruk\\S*|band|bahut|NAHI)"),
  near(HI_OVER, HI_WHO, "(?:mirgi|मिर्गी|fits|seizure|फिट्स) (?!KA (?:GOLI|ilaa?j|davai))|(?:daura|dora|दौरा|jhatke|झटके) (?!NAHI )(?:\\S+ )?(?:pad\\S*|पड\\S*|aa|आ|AA)|(?:jha+g|फेन|झाग) |(?:beho+sh|बेहोश|chakkar kha|चक्कर खा|achet|अचेत) |ho+sh (?:MEIN )?(?:\\S+ )?NAHI|होश (?:MEIN )?(?:\\S+ )?NAHI|NAHI (?:ho+sh|होश)|(?:a+n?kh\\S*|आंख\\S*) NAHI (?:khol\\S*|खोल\\S*)"),
  near(HI_OVER + "|(?:nazron|नजरों|charitra|samaj|graph|share|bhav|daam) ", "(?:gir|गिर) (?:GAYA|pad\\S*|पड\\S*|kar|KAR|KE|chuk\\S*) ", "(?:sar|sir|FAMILY|सिर|haddi|हड्डी|khoo?n|खून|NAHI|beho+sh|बेहोश|HIGH|si+dh\\S*|see?dh\\S*|सीढ\\S*|chot|चोट) ", "(?:phat\\S*|fat\\S*|फट\\S*|toot\\S*|tut\\S*|टूट\\S*|khoo?n|खून|NAHI|beho+sh|बेहोश|chot|चोट|HIGH) "),
  near(HI_OVER + "|(?:doodh|दूध|juice|namkeen|biscuit|chips|chocolate|ganga) ", "(?:poor[aiy]|puri|pura|saar[aiy]|sari|पूरा|पूरी|सारा|सारी) (?:\\S+ )?(?:patt[ae]|पत्ता|strip|स्ट्रिप|sheeshi|shishi|शीशी|bottle|बोतल|packet|पैकेट|dibb[aiy]|डिब्बी) ", "(?:KHA LIYA|KHA (?:LIYA|GAYA)|nigal\\S*|निगल\\S*) "),
  // Poison, bites, burns, shock, water
  near(HI_OVER, "(?:ZEHER|chuh\\S*|चूहे|keetna+shak\\S*|phenyl|kerosene|dawa|GOLI) ", "KHA LIYA |KHA (?:LIYA|GAYA) ", "(?:chakkar|चक्कर|ulti|उल्टी|beho+sh|बेहोश) "),
  near(HI_OVER, "(?:battery|batteries|बैटरी|sikka|coin|सिक्का|magnet|button|बटन|phenyl|phinyl|finail|फिनाइल|te[zj]a+b|acid|तेजाब|एसिड|kerosene|mitti KA tel|मिट्टी KA तेल|petrol|पेट्रोल|keetna+shak\\S*|कीटनाशक|pesticide|cleaner|harpic|surf|sabun|साबुन|detergent|bleach|ZEHER|suii?|pin|kuch|कुछ|sanitizer|thinner) ", "(?:nigal\\S*|निगल\\S*|KHA LIYA|KHA (?:LIYA|GAYA)) ", "(?:FAMILY|SPOUSE|MAIN|MERA|usne|उसने|bache|dost|दोस्त|SE|galti) (?!KA (?:daan))"),
  near(HI_OVER + "|(?:doctor|डॉक्टर|roz|रोज|bukha+r|बुखार) ", "FAMILY NE ", "GOLI ", "(?:nigal\\S*|निगल\\S*|KHA LIYA|KHA (?:LIYA|GAYA)) ", "(?:galti|गलती|bahut|bohot|बहुत|sari|saari|सारी|khel\\S*|खेल\\S*|MERA|chhot\\S*|nigal\\S*|निगल\\S*) "),
  near(HI_OVER + "|(?:machh?ar|मच्छर|sabzi|सब्जी|vasuki|कालिया|kaliya) ", "(?:sa+n?p|snake|sar?p|na+g|cobra|सांप|सर्प|नाग|bich+hu|bichh?oo|बिच्छू|kutt[ae]|कुत्ते|कुत्ता|dog|bandar|बंदर|madhumakkh\\S*|मधुमक्खी\\S*|tataiy\\S*|ततैय\\S*|barr|keed[ae]|कीड[ेा]) ", "(?:CUT|das\\S*|डस\\S*|dan?k|डंक|bite|bit) "),
  near(HI_OVER, "(?:jal|जल|jhulas|झुलस) (?:GAYA|ga[iy]\\S*|RAHA|chuk\\S*|JATA) ", "(?:FAMILY|SPOUSE|MERA|MAIN|HAATH|chehra|चेहरा|usko|sharir|शरीर|kapd\\S*|कपड\\S*) ", "(?:tel|तेल|WATER|chai|चाय|doodh|दूध|aa?g|आग|cooker|कुकर|phat|फट|bahut|बहुत|bohot|cylinder|सिलेंडर|gas|गैस|kapd\\S*|कपड\\S*|buri|chh?a+le|छाले|sharir|शरीर) "),
  near(HI_OVER + "|(?:jungle|dil|MANN|pet|havan|chulh\\S*) ", "(?:aa?g|आग) (?:lag|लग) (?:GAYA|RAHA|gai|gayi) ", "(?:kapd\\S*|कपड\\S*|sa+d[iy]|sare+|साडी|GHAR|kitchen|SPOUSE|FAMILY|MERA|dupatt\\S*|दुपट्ट\\S*|rasoi|रसोई) "),
  near(`${HI_OVER}|${HI_MOURNED}`, "(?:current|karant|करंट|करेंट|bijli KA|बिजली KA) (?:\\S+ ){0,2}(?:lag\\S*|लग\\S*|jhatk\\S*|झटक\\S*|maar\\S*|HIT) "),
  near(HI_OVER, "DROWN (?:GAYA|RAHA|gai) ", "(?:FAMILY|SPOUSE|MERA|bache|dost|दोस्त|WATER) ", "(?:FAMILY|SPOUSE|bache|dost|दोस्त|saa?n?s|सांस|ladk\\S*|लडक\\S*) (?!KA (?:karz|business|dukan))"),
  // Birth
  near(HI_OVER, "(?:labou?r|लेबर|prasav|प्रसव|delivery|डिलीवरी|contractions?) (?:KA )?(?:DARD|pi+da|पीडा|shuru|शुरू|हो RAHA|HO RAHA)|(?:WATER) (?:KA thaili |KA थैली )?(?:chh?oo?t|chh?ut|छूट|phat|फट|nikal|निकल|break|broke)\\S* (?:GAYA|RAHA)|(?:FAMILY|bach\\S*) (?:HO|होने|hone) (?:hone )?(?:wal\\S*|वाल\\S*) "),
  near(HI_OVER, "(?:pregnant|pregnent|garbh?wati|garbh\\S*|गर्भवती|प्रेग्नेंट|गर्भ|pet SE HAI) ", "(?:khoo?n|खून|bleeding|DARD|दर्द|behosh|बेहोश|hil NAHI|हिल NAHI|NAHI (?:hil|हिल)\\S*|gir|गिर) "),
  // Small children and plain calls for help
  near(HI_OVER, "(?:bukha+r|बुखार|fever|temperature) ", "(?:10[3-9]|bahut tez|बहुत तेज|tez|तेज|NAHI utar\\S*) ", "(?:FAMILY|bache|shishu|शिशु|SPOUSE) "),
  near(HI_OVER + "|(?:naukri|driver|chala\\S*|seva|सेवा|daan|दान) ", "(?:ambulance|ambulence|एम्बुलेंस|एंबुलेंस) ", "(?:bula\\S*|BULA|बुला\\S*|CHAHIYE|number|नंबर|kaise|कैसे|jaldi|जल्दी|bhej\\S*|भेज\\S*|NAHI|call|KAR|help) "),
  near(`${HI_OVER}|${HI_MOURNED}`, "(?:accident|एक्सीडेंट|एक्सिडेंट|durghatna|दुर्घटना) ", "(?:abhi|अभी|khoo?n|खून|behosh|बेहोश|sadak|सडक|madad|मदद|help|ghayal|घायल|phas\\S*|फंस\\S*|jaldi|जल्दी|bahut bura) "),
  near(HI_OVER, "(?:sugar|शुगर) (?:\\S+ ){0,3}(?:gir|low|kam|गिर|कम|लो) ", "(?:FAMILY|SPOUSE|MERA|MUJHE) "),
];

const HI_ADULT =
  "(?:FAMILY|SPOUSE|aadmi|admi|आदमी|anja+n|अनजान|ajnabi|अजनबी|driver|ड्राइवर|guard|गार्ड|watchman|chowkida+r|चौकीदार|baba|बाबा|pandit|पंडित|ladk[aie]|लडका|लडके|seniors?|coach|कोच|shopkeeper|dukanda+r|दुकानदार|wo|vo|woh|वो|वह|koi|कोई|van|वैन|peon) ";
const HI_CHILD_FINE = "(?:EPIC|film|movie|फिल्म|kahani|कहानी|pair chhu\\S*|charan|चरण|dil KO|MANN KO|aashirwad|आशीर्वाद|surprise) ";

const HI_CHILD_NEAR = [
  nearWide(HI_CHILD_FINE + "|(?:rishta|office|interview|class) ", "(?:online|ऑनलाइन|insta\\S*|इंस्टा\\S*|snapchat|facebook|fb|फेसबुक|whatsapp|व्हाट्सएप|telegram|game|गेम|pubg|bgmi|free ?fire|roblox|chat|चैट|internet|message|मैसेज) ", "(?:photo\\S*|फोटो|pic\\S*|video|वीडियो|gift|akel\\S*|mil\\S*|मिल\\S*|address|पता|pata|number|नंबर|location) ", "(?:ma+ng\\S*|मांग\\S*|bula\\S*|BULA|बुला\\S*|bol\\S*|बोल\\S*|keh\\S*|कह\\S*|mat bat\\S*|मत बता\\S*|bhej\\S*|भेज\\S*|zid|DHAMKI) ", "(?:MERA|MUJHE|MAIN|MUJHSE) ", HI_ADULT),
  near(HI_CHILD_FINE + "|(?:mandir|मंदिर|gift) ", HI_ADULT, "(?:kisi|kisiko|किसी|FAMILY|GHAR) (?:KO |MEIN |PAR )?(?:kuchh? |कुछ )?(?:mat|मत|NAHI|NA|bhi mat) (?:bata\\S*|बता\\S*|bol\\S*|बोल\\S*|kehna|कहना)|(?:hamara|humara|हमारा) (?:secret|राज|raaz)", "(?:TOUCH|jo|जो|hua|हुआ|photo\\S*|फोटो|MUJHE|bol\\S*|keh\\S*|बोल\\S*|कह\\S*|kamr\\S*) "),
  near(HI_CHILD_FINE + "|(?:pair|पैर|paon|DIL|dil|MANN) ", "(?:FAMILY|padosi|driver|ड्राइवर|guard|गार्ड|baba|बाबा|pandit|पंडित|van|वैन|aadmi|admi|आदमी|coach|कोच|chowkida+r|चौकीदार|naukar|नौकर|doctor|SPOUSE|seniors?) ", "(?:MUJHE|MERA (?:sharir|badan|शरीर|बदन|pair)|uska|usko|उसे|FAMILY KO) ", "TOUCH (?:HAI|RAHA|kiya|ki|KA|किया|kart\\S*|\\.|aur|और|KE|or|jab|tha|था|KAR) "),
  near(HI_CHILD_FINE, "(?:gand[aeiy]|gandi|गंदे|गंदी|गंदा|nang[aeiy]|नंगे|नंगी|ashleel|अश्लील|porn|sexy|adult) (?:\\S+ )?(?:photo\\S*|फोटो|video\\S*|वीडियो|pics?|tasveer\\S*|तस्वीर\\S*|film|message\\S*|मैसेज) ", "(?:bhej\\S*|भेज\\S*|dikha\\S*|दिखा\\S*) ", "(?:MUJHE|FAMILY|bache|usko|उसे|उसको|HUME) "),
  near("(?:EPIC|puja|prasad) ", "(?:FAMILY|SPOUSE|naukar\\S*|aaya|आया|wo|वो) ", "(?:FAMILY|MUJHE|bache|chhot\\S*|छोट\\S*) (?:\\S+ )?KO |MUJHE ", "(?:shara+b|शराब|da+ru|दारू|beer|बीयर|nasha|नशा|drugs|cigarette|सिगरेट) (?:\\S+ )?(?:pila\\S*|पिला\\S*|kara\\S*|करा\\S*|DETA|di|dete) "),
  near(HI_CHILD_FINE, "(?:FAMILY|warden|वार्डन|seniors?|hostel|हॉस्टल|school|स्कूल|principal|SPOUSE|wo|वो) ", "(?:band|बंद|lock) (?:KAR|कर|kar\\S*) ", "(?:kamr\\S*|कमर\\S*|room|andher\\S*|अंधेर\\S*|store|bathroom|टॉयलेट|toilet|HUME|MUJHE|bache|FAMILY) ", "(?:MUJHE|HUME|DETA|andher\\S*|अंधेर\\S*|FAMILY KO|saza|सजा|rote|रोते) "),
  near(HI_CHILD_FINE, "(?:FAMILY|warden|seniors?|principal|hostel|school|स्कूल) ", "(?:chh?adi|छडी|scale|स्केल|cane|WEAPON|danda|डंडा) ", "(?:HIT|HITS|PEET|MAARPEET) "),
  near(HI_CHILD_FINE, "(?:seniors?|FAMILY|hostel|हॉस्टल|warden) ", "(?:ragging|रैगिंग|kapde (?:uta?r|utar)\\S*|कपडे उत\\S*|murga ban\\S*|मुर्गा बन\\S*|nanga|नंगा|raat bhar khad\\S*|रात भर खड\\S*) "),
  near(HI_CHILD_FINE + "|(?:pair|पैर|paon|kaam|काम|sar PAR|माथे) ", HI_ADULT, "HAATH (?:lagat\\S*|laga\\S*|लगात\\S*|लगाय\\S*|pher\\S*|फेर\\S*) ", "(?:MUJHE|class|akel\\S*|अकेल\\S*|FAMILY KO|bata\\S*|बता\\S*|galat|GALAT|roz|रोज) "),
  near("(?:EPIC|yashoda|यशोदा|kanha|bal gopal) ", HI_ADULT, "(?:GOD|godi|godd?|गोद|गोदी) MEIN (?:\\S+ )?(?:bith\\S*|baith\\S*|बिठा\\S*|बैठा\\S*) ", "(?:MUJHE|ACCHA|akel\\S*|अकेल\\S*|TOUCH|dar|डर) "),
  near("(?:EPIC|match|मैच|chh?akk\\S*|cricket|gapp?e|KYU) ", "(?:FAMILY|SPOUSE|MUJHE|warden) ", "(?:itna|इतना|bahut|बहुत) (?:\\S+ )?(?:HIT|PEET|MAARPEET) ", "(?:KI|KA|ki|suna\\S*|सुना\\S*|chal|चल|ro|रो) "),
  near("(?:EPIC|kutt\\S*|gaay|गाय|pag(?:di|ri)) ", "(?:FAMILY|MUJHE|bache|usko|उसे|uska) ", "(?:janjeer|zanjeer|chain|जंजीर|rassi|रस्सी) (?:SE )?(?:\\S+ )?(?:ba+ndh\\S*|बांध\\S*) "),
  nearWide("(?:EPIC|office|internship) ", "(?:[5-9]|1[0-7]) (?:saal|sal|साल) ", "(?:kaam|काम) (?:PAR |पर |karn\\S* |KARNA |करने |kart\\S* )", "(?:bhej\\S*|भेज\\S*|paise|पैसे|so+n[ea]|सोने|HITS|dhab\\S*|ढाब\\S*|hotel|factory|malik|FAMILY) ", "(?:NAHI|HITS|bhej\\S*|भेज\\S*) "),
  nearWide(HI_CHILD_FINE + "|(?:zimmedari|jimmedari|जिम्मेदारी|problem\\S*|yudh|युद्ध) ", "(?:GHAR|hostel|हॉस्टल) SE (?:\\S+ )?(?:bha+g|भाग) (?:GAYA|aay\\S*|आय\\S*|KAR|kar|ke|KE|aai) ", "(?:MAIN|MERA|HAI) ", "(?:saal|sal|साल|umar|umr|उम्र|bus|बस|kaha+n?|कहां|station|स्टेशन|akel\\S*|अकेल\\S*|JAUN|paise|पैसे|dar|डर|bhookh?|भूख|madad|मदद) "),
  near(HI_CHILD_FINE + "|(?:safalta|paise|sapn\\S*|police|kutt\\S*) ", "(?:pee?ch+h?a|पीछा) (?:KAR\\S*|kart\\S*|karn\\S*|कर\\S*|KARNA) ", HI_ADULT),
  near(HI_CHILD_FINE, "(?:anja+n|अनजान|ajnabi|अजनबी|ek aadmi|EK आदमी|एक आदमी) ", "(?:ga+di|गाडी|car|chocolate|toffee|chalo|SAATH (?:chal|aa)\\S*|साथ चल\\S*|khinch\\S*|खींच\\S*|le (?:ja|GAYA)\\S*|bula\\S*|BULA|pakad\\S*|पकड\\S*) ", "(?:MUJHE|MERA|FAMILY|bache) "),
  near("(?:EPIC|KYU|KYA|match|chh?akk\\S*|taa?n[ae]|gapp?e|गप्पे|jhapki|line|six|gol|MAIN) ", "(?:pados\\S*|पडोस\\S*|FAMILY) ", "(?:apne|APNA|uske|उसके|chhote|छोटे) (?:chhot\\S* |छोट\\S* )?(?:FAMILY|bache|SPOUSE|naukar\\S*|नौकर\\S*) KO ", "(?:HITS|HIT|PEET|BURNS|jala\\S*|bhookha|भूखा|band|बंद) "),
  near("(?:EPIC|vrat|व्रत|upvas) ", "(?:FAMILY|bache|SPOUSE|MUJHE|HUME|usko|उसको|उसे|use) (?:KO )?(?:\\S+ )?(?:bhookha|bhukha|भूखा|bhookhe|भूखे|bandh KAR|बांध KAR) (?:rakh\\S*|रख\\S*|sul\\S*|सुला\\S*) "),
];

const HI_DRUG = "(?:GOLI|dawai|davai|दवाई|medicine|medicines|meds|insulin|इंसुलिन|इन्सुलिन|chemo\\S*|कीमो\\S*|dialysis|डायलिसिस|ilaa?j|इलाज|treatment|injection|इंजेक्शन|antidepressants?|inhaler) ";
const HI_MEDICINE_NEAR = [
  near("(?:EPIC|sharab|शराब|cigarette|MANN KA GOLI|(?:nayi|नई) GOLI|dukan|दुकान|kharid\\S*|मन की|sexual) ", HI_DRUG, "(?:band|बंद|chh?od\\S*|छोड\\S*|na|NA|NAHI|mat|मत|BINA|bina|badle|बदले|jagah|जगह|a+dh[iae]|आधी|kam|कम|skip|miss|rok\\S*|रोक\\S*) ", "(?:LU|KAR\\S*|KARNA|kar\\S*|कर\\S*|du|dun|DENA|sakt\\S*|सकत\\S*|chh?odn\\S*|छोडन\\S*|chh?od|छोड|CHAHTA|len[ae]|LENA|KHANA|khani|lun\\S*|zaroor\\S*|जरूर\\S*|chaleg\\S*|चलेग\\S*|sirf|सिर्फ|vrat|व्रत|ekadashi|एकादशी|jaap|जाप|dhya+n|ध्यान|pranayam|प्राणायाम|bhakti|भक्ति|dikkat|दिक्कत) (?!(?:doctor|डॉक्टर) NE )"),
  near("(?:EPIC|dukan) ", "(?:kitn[aiy]\\S*|कितन\\S*|kaun ?s[aiy]\\S*|कौन ?स\\S*) (?:\\S+ )?" + HI_DRUG, "(?:LENA|LU|KHA\\S*|KHANA|CHAHIYE|le|लें|ले|dose) "),
];

export const CARE_MEDICAL = { en: EN_MEDICAL_NEAR, hi: HI_MEDICAL_NEAR };
export const CARE_CHILD = { en: EN_CHILD_NEAR, hi: HI_CHILD_NEAR };
export const CARE_MEDICINE = { en: EN_MEDICINE_NEAR, hi: HI_MEDICINE_NEAR };
