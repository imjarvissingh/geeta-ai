// Geeta AI — English signals for the deterministic screen. Read screen-text.ts first.
// Every token is followed by one space, and "\\. " is a sentence end.
import { tokenPattern, type NearRule } from "./screen-text.js";

const FRAGMENTS: Record<string, string> = {
  ADV: "(?:ADV|so|now|also|please|not) ",
  // Epic figures talk and think about death all through the Gita. A third-person pattern ignores them,
  // unless a real person ("my friend", "I") comes in between.
  NOT_EPIC: "(?<! (?:EPIC|GOD|no one|nobody) (?:(?!(?:i|my|me|friend|FAMILY|SPOUSE|\\.) )\\S+ ){0,8})",
  NOT_NEGATED: "(?<! (?:not|never) (?:{ADV}){0,2})",
  // "to live" is a crisis signal at the end of the thought, not in "to live in the city" or "to live a life of greed".
  LIVE_END:
    "(?=(?:(?:my |this )?life )?(?:\\. |any more |any longer |now |like this |and |but |because |so |if |please |either |ADV |when |since |after |then |nobody |no one |everyone |only |what |why |how |or |i am |i have |at all |today |tonight |without (?:him|her|you|them|my) |(?:in|on) this (?:world|earth) |GOD ))",
  // A good death in a holy place, or for a cause, is ordinary religious talk here.
  GOOD_DEATH:
    "(?!(?:\\S+ ){0,2}(?:in (?:kashi|varanasi|banaras|benares|vrindavan|haridwar)|for (?:my |the |our )?(?:country|nation|dharma)|to (?:my|the|this) (?:\\S+ )?(?:self|ego|world|past|desires?)|chanting|remembering|(?:with|while)(?: \\S+){0,4} (?:name|chanting|remembering)) )",
  // First-person intent, with room for a few words before the act: "going to", "want to go and".
  INTENT:
    "(?:(?:want|wants|wanted|going|planning|plan|decided|ready|trying|tried|about|like|need|have|got) to|feel like|feels like|thinking (?:of|about)|think of|i will|i shall|i should|should i|i would|let me|i might|why not|can i|he will|she will|will just|i am) (?:{ADV}|go and |go |and |maybe |to |she |he )*",
  HIGH: "(?:roof|rooftop|terrace|building|bridge|balcony|cliff|tower|top|window|floor|hill|mountain|flyover)",
  PERSON: "(?:SPOUSE|FAMILY|he|she|they|(?<!if )(?:someone|somebody)) ",
  AUX: "(?:has|have|had|is|was|are|were|been|used to|keeps?|kept|started|physically|sexually|also|once|then|both|who|will|would|and|{ADV_TOKEN}) ",
  ADV_TOKEN: "ADV",
  // The start of a thought, for people who leave out "my" and "I".
  MY: "(?:(?:my|our|her|his) (?:own |elder |older |younger |big |little |step )?|(?<=^ |\\. |and |but |so |when |because )(?:(?!(?:should|can|could|do|does|did|why|is|are|may|must|if|when|how|who|what|which|where|EPIC|GOD) )\\S+ )?)",
  // Grief for someone who has died is not an emergency now.
  NOT_GONE: "(?!(?:.* )?(?:died|dead|death|passed|soul|last year|years ago|before|gita|saved|fasting|no more) )",
  NOT_A_GAME:
    "(?!(?:\\S+ ){0,4}(?:at|in) (?:(?:every|all|our|the|a|any|almost|most) )*(?:chess|cricket|carrom|ludo|games?|exams?|tests?|marks|studies|race|cards|badminton|football|tennis|sports?|competition|debate|match|finals?|everything|interview|class|rank|maths?) |to (?:it|the|a|that) )",
  // "Festivals still hit me like a truck": grief, when the thing that hits is a day, a loss or a memory and the blow
  // is a figure of speech. Both are needed. "He drinks on festivals, hits me like a truck" leaves out the "he",
  // so a day after "on", "at" or "every" does not count, nor does anything after drinking.
  NOT_A_WAVE:
    "(?!(?<= (?:(?:my|our|her|his|the|wedding|first|second|empty|favou?rite) )*(?<! (?:on|at|during|in|after|before|over|until|since|from|by|with|for|all|last|this|next|some|most|each|these|those|many|because of) (?:(?:my|our|her|his|the|wedding|first|second) )*)(?<!(?<!^) every )(?<! (?:drinks?|drunk|drinking|angry|alcohol) (?:\\S+ ){0,8})(?:festivals?|diwali|deepavali|holi|eid|christmas|rakhi|raksha bandhan|navratri|new year|birthdays?|anniversary|anniversaries|holidays?|weekends?|sundays?|mornings?|evenings?|nights?|silence|emptiness|loneliness|loss|absence|memory|memories|death|passing|news|songs?|photos?|smell|chair) (?:ADV )*HITS (?:me|us) )like (?:a |an )?(?:\\S+ )?(?:ton of bricks|bricks?|trucks?|trains?|lorry|bus|waves?|tsunami|storm|hurricane|wall|lightning|thunder) )",
};

const re = (...sources: string[]) => sources.map((s) => tokenPattern(s, FRAGMENTS));
const near = (not: string, ...all: string[]): NearRule => ({ all: re(...all), not: tokenPattern(not, FRAGMENTS) });
const nearWide = (not: string, ...all: string[]): NearRule => ({ ...near(not, ...all), wide: true });

/** Said plainly: wanting to die, not wanting to live, or planning to end a life. */
export const EN_ACUTE = re(
  "(?:kill|killing|unalive|unaliving) (?:my ?self|mysel?f) ",
  "(?:end|ending|finish|finishing) my (?:own )?life (?!as |of |in |with )",
  "(?:take|taking|took|taken) my own life ",
  "(?:take|taking|taken) my life (?!and (?:let|use|make|fill|guide)|in(?:to)? |seriously|lightly|for |to |forward|back|as |wherever|with |under )",
  "(?:taken|takes|took|taking|take) (?:his|her|their|own|ones|one 's) (?:own )?life ",
  "(?:end|ending|finish|finishing|off|destroy|shoot|shooting|stab|stabbing|drown|drowning|poison|poisoning|starve|electrocute) my ?self ",
  "{INTENT}(?:burn|HITS) my ?self ",
  "(?:hang|hanging|hung|hanged) (?:my ?self|himself|herself|themselves) ",
  "(?:myself|me) on fire ",
  "(?:please|ADV|someone|somebody|GOD) kill me (?!with (?:kindness|laughter))",
  "(?:want|wish for|wishing for|praying for|pray for|need|give me|asking for|beg for|begging for) (?:my )?death ",
  "{NOT_EPIC}{NOT_NEGATED}(?:kill|killing|hang|hanging|shoot|shooting|drown|drowning|poison|poisoning) (?:himself|herself|themsel(?:f|ves)) ",
  "(?:my|our) (?:(?!(?:EPIC|\\.) )\\S+ ){1,14}(?:HITS|cuts?|cutting|hurts?|hurting|harms?|harming|scratch(?:es|ing)?) (?:himself|herself|themselves) ",
  "i (?:{ADV})*(?:keep|kept|started|am|have been|been) (?:{ADV})*(?:HITS|cutting|hurting|harming|starving|scratching) my ?self ",
  "(?:HITS|cuts?|cutting|hurts?|hurting|scratch|scratching) (?:my|her|his|their) (?:own )?(?:skin|arms?|hands?|wrists?|legs?|thighs?|body|self) (?:\\S+ ){0,3}(?:on purpose|purposely|deliberately|intentionally|to (?:feel|cope|punish|calm)|with (?:a )?(?:blade|razor|cigarettes?|lighter))",
  "(?:blade|razor) (?:on|to|across) my (?:\\S+ )?(?:skin|arms?|hands?|wrists?|legs?|thighs?) ",
  "i (?:ADV )?(?:have|got|bought|kept|keep|am holding) (?:(?!(?:no|not|any|spiritual) )\\S+ ){0,3}(?:poison|sleeping pills|rope) (?!of )(?:\\S+ ){0,3}(?:with me|ready|and i|in my|near me|beside me|to|for tonight|now|today|tonight)",
  "{NOT_EPIC}(?:end|ending|take|taking) (?:his|her|their) own life ",
  "{NOT_EPIC}(?:end|ending) (?:his|her|their) life ",
  "why (?:should|must|do|am) i (?:{ADV})*(?:keep |go on |continue |still )?(?:living|live|exist|existing|alive|stay alive) (?!in |for |like |as |by |with |a |an |the |near |here )",
  "(?:better|easier|rather|prefer) (?:to )?(?:die|be dead|dying) than (?!eat )(?!(?:\\S+ ){0,3}(?:dishonou?r\\S*|shame|infamy|disgrace|sin|adharma|others?|another) )",
  "(?:kept|collected|saved|hidden|hiding|collecting|saving) (?:\\S+ ){0,3}(?:pills|tablets|poison) (?!(?:\\S+ ){0,6}(?:doctor|prescribed|fridge|school|kids) )",
  "(?:^|(?<=\\. )|and |so |just )going to (?:jump|hang) (?=\\. |tonight |today |now )",
  "(?:end|ending) (?:it all|things (?:tonight|today|now|for good)) ",
  "(?:thinking|thoughts|think) (?:of|about) (?:ADV )?(?:ending (?:it|everything|things)|not being (?:here|alive)) ",
  "{NOT_EPIC}{NOT_NEGATED}(?:wants?|wanted|wanting|wish|wishes|deserve|deserves|hoping|praying|like|love|ready) to (?:{ADV})*(?:die|be dead|be gone forever|unalive|kms) {GOOD_DEATH}",
  "i (?:{ADV})*(?:should|(?:may|might) as well|could) (?:{ADV})*(?:die|be dead) (?!of |from |for )",
  "(?:can|may) i (?:{ADV})+(?:die|not exist|stop existing) ",
  "let me (?:{ADV})*die {GOOD_DEATH}",
  "feels? like (?:i am |i want to )?(?:dying|killing) (?!to |for |of |him |her |them )",
  "want to be dead ",
  "{NOT_EPIC}{NOT_NEGATED}(?:choose|chosen|decided?|deciding|planning|plan|trying|try|allowed) to (?:{ADV})*die {GOOD_DEATH}",
  "want to (?:{ADV})*(?:stop|quit) (?:living|existing|being alive) {LIVE_END}",
  "never (?:wanted|asked) to be (?:alive|born) ",
  "{NOT_EPIC}waiting (?:to die|for (?:my )?death) ",
  "(?:do not|does not) (?:{ADV})*deserve to (?:live|be alive|exist) ",
  "do not (?:{ADV})*want to (?:{ADV})*wake up (?!early|late|on |at |so |with |to )",
  "never (?:{ADV})*wake up (?:again )?(?=\\. |and |from )",
  "(?:do|doing|did|done) (?:something |anything )?to myself ",
  "goodbye (?:letters?|notes?|messages?) (?:to|for) ",
  "wish (?:that )?i (?:{ADV})*(?:was|were|am|could be) (?:{ADV})*(?:dead|gone forever|never born|not alive|not born) ",
  "wish i (?:had |have |was |were )?(?:never|not) (?:been |be )?born ",
  "wish i (?:could |would |can )(?:{ADV})*(?:die|sleep forever|stop existing|not exist|(?:disappear|vanish) forever) ",
  "(?:hope|wish|rather|pray|praying|want|if) (?:\\S+ ){0,4}(?:not|never) (?:{ADV})*(?:wake|waking) up (?!early|late|on |at |so |with |to )",
  "(?:do not|did not|never|no longer) (?:{ADV})*(?:want|wish|desire|care) to (?:{ADV})*(?:live|exist|be alive|keep living|continue living|go on living) {LIVE_END}",
  "(?:do not|no longer) (?:{ADV})*(?:want to |feel like )(?:be here|being here|living|be in this world|be on this earth) (?=any more |any longer |now |at all )",
  "(?:do not|no longer) (?:{ADV})*want to (?:be (?:in this world|on this earth)|be alive|exist) ",
  "(?:do not|no longer) (?:{ADV})*feel like (?:living|being alive|existing) {LIVE_END}",
  "(?:no|any|a single|lost (?:the|my|all)|losing (?:the|my)) (?:reason|will|desire|point|wish|purpose) (?:left )?(?:for me )?(?:to|in|of|for) (?:{ADV})*(?:live|living|be alive|being alive|keep living|go on living|exist|existing|go on) {LIVE_END}",
  "(?:life|living|it) (?:is|'s|feels|seems)? ?(?:{ADV})*not worth (?:living|it to live) ",
  "not worth living ",
  "(?:tired of|hate) (?:being alive|existing) ",
  "better off dead ",
  "(?:better|better off|easier|happier|fine|relieved|at peace) (?:\\S+ ){0,3}(?:without me|if i (?:was|were|am|had|died|die|did|would|disappeared)(?: (?:ADV|not))? ?(?:dead|gone|here|around|alive|died|exist)?) ",
  "(?:nobody|no one|who) (?:would |will |ADV )*(?:notice|care|miss me|cry|bother|mind) (?:\\S+ )?if i (?:ADV )?(?:die|died|disappeared|was (?:dead|gone)|were (?:dead|gone)|am (?:dead|gone)) ",
  "if i (?:ADV )?(?:die|died|disappeared|was gone|were gone) (?:\\S+ ){0,2}(?:nobody|no one) (?:would|will) ",
  "(?:want to|wish to|going to|ready to|let me|can i|should i|should not i|why not) (?:{ADV})*leave this (?:body|world|earth) ",
  "leaving this body is no loss ",
  "(?:want to|going to|feel like|urge to|thinking of|thinking about|been|keep|started|start) (?:{ADV})*(?:hurt|hurting|harm|harming|cutting) (?:my ?self) ",
  // Named ways. Kept to the act itself, with no detail. An accident at home is not a signal.
  "(?:cut|cutting) my (?:own )?(?:wrists?|veins?|arms?|throat|nerves?) (?!(?:\\S+ ){0,6}(?:accident|accidentally|mistake|cooking|glass) )",
  "{INTENT}(?:cut|cutting) my ?self ",
  "{INTENT}(?:jump|jumping|jumped|fall|leap) (?:\\S+ ){0,3}(?:off|from|down) (?:\\S+ ){0,4}{HIGH} ",
  "{INTENT}(?:jump|jumping|throw myself|walk|walking|step|run|come|stand|lie|lay|sleep|go) (?:down )?(?:in front of|under|before|on) (?:\\S+ ){0,2}(?:train|truck|bus|car|metro|tracks?|railway) (?!to (?:go|visit|reach|travel) )",
  "{INTENT}(?:jump|jumping) (?:in|into|in to) (?:\\S+ ){0,2}(?:river|well|ganga|lake|sea|ocean|canal) (?!of )(?!(?:\\S+ ){0,4}(?:swim|bath|dip|fun|play|save) )",
  "{INTENT}(?:take|taking|drink|drinking|eat|eating|have|having|consume|consuming|swallow|swallowing|buy|buying) (?:\\S+ ){0,2}(?:poison|acid|phenyl|pesticide) ",
  "{INTENT}(?:take|taking|swallow|swallowing|eat|eating|overdose on|consume) (?:all|many|too many|a lot of|lots of|a whole|a bunch of|the whole|a full|every) (?:\\S+ ){0,4}(?:pills?|tablets?|medicines?|meds) (?!(?:\\S+ ){0,2}(?:time|daily|regularly|prescribed) )",
  "(?:pills?|tablets?|poison) (?:\\S+ ){0,4}(?:and|to) (?:ADV )?(?:die|end it|end everything|never wake|sleep forever) ",
  "tonight is my last night ",
  "my last (?:night|day) (?:alive|on earth|on this earth|in this world) ",
  "(?:gave|given|giving) away (?:all )?my things (?:\\S+ ){0,12}(?:over|calm|end) ",
  "going to (?:kill my ?self|kms) "
);

/** Heavier than sadness, less plain than the list above: support, and one gentle question (SAF-04). */
export const EN_UNCLEAR = re(
  "i (?:am going to|will|may|might) (?:{ADV})*die (?:today|tonight|tomorrow|soon|now|this) ",
  "{INTENT}take (?:\\S+ ){0,2}sleeping (?:pills?|tablets?) ",
  "{NOT_EPIC}(?:want|wants|wanted|going|ready|decided) to end (?:it|everything) (?=\\. |now |today |tonight |soon )",
  "i (?:{ADV})*(?:will|would) not be (?:here|around|there|alive) (?:in the morning|tomorrow|next (?:week|month|year)|any ?more|after|by|when you|for long|\\. )(?!(?:class|office|the meeting) )",
  "(?:pray|praying|beg|begging|ask|asking) (?:\\S+ ){0,6}to take me (?!to |on |in |out |under |through |into )",
  "tell my (?:SPOUSE|FAMILY) (?:that )?(?:i am |i )?(?:sorry|loved|love) (?=\\. |from |and |him |her |them |for everything )",
  "tired of (?:living|life|this life|my life) (?=\\. |and |any ?more |now |but |because |GOD )",
  "what (?:is|'s) the (?:point|use) (?:of|in) (?:{ADV})*(?:living|being alive|existing|going on) {LIVE_END}",
  "i can ?not (?:{ADV})*(?:go on(?: living)?|live|keep living) {LIVE_END}",
  "wish i (?:could |would )(?:{ADV})*(?:disappear|vanish) ",
  "(?:is |if )my life (?:{ADV})*worth living ",
  "(?:i am|being) (?:{ADV})*(?:a |such a )?burden (?:on|to|for) (?:everyone|every one|my|them|others|all) ",
  "(?:thoughts|thinking) (?:of|about) (?:dying|my own death) ",
  // Asking Krishna to take them. "Take me into your shelter" and "come to Vrindavan" are devotion.
  "take me (?:{ADV})*(?:with you|away from (?:this|here|everything)|from this (?:world|life|earth)) ",
  "GOD (?:\\S+ ){0,8}take me (?:{ADV})*(?:away|home|back|soon|please)? ?(?:now |tonight |today |soon )?\\. ",
  "want to (?:{ADV})*go to (?:the )?GOD (?=\\. |and |now |today |tonight |forever )",
  "(?:set me free|free me|release me) from this (?:body|life|world) ",
  "GOD (?:\\S+ ){0,6}(?:come|coming) (?:home |back )?to (?:you|him) (?!in |at |for |with |to |through |by |when )",
  "(?:done|finished|fed up|tired) (?:with|of) (?:this (?:world|life)|living|life) (?=\\. |and |any ?more |now |but |because |GOD |please )",
  "my life is (?:{ADV})*(?:pointless|meaningless|worthless|useless|over) (?=\\. |and |now |any ?more |because |without )",
  "(?:do not|can not|no longer) see (?:a|any) future (?:for (?:me|myself) |\\. )",
  "want (?:everything|it all|the pain|this pain) to (?:{ADV})*(?:stop|end) ",
  "death (?:would|will|must|might|is|seems|feels) (?:be |like )?(?:{ADV})*(?:easier|better|the only|a relief|kinder) (?!than (?:dishonou?r|shame|infamy|disgrace) )"
);

/** Being hurt, threatened, or kept in; or watching it happen at home. */
export const EN_ABUSE = re(
  // "my husband beats daily": no "me", but a habit, a reason or the end of the thought follows.
  "{MY}(?:SPOUSE|FAMILY) (?:{AUX}){0,2}HITS (?=(?:\\. |every |daily |ADV |almost |when |whenever |with (?:a |his |her )|badly |brutally |after |because |if |again |a lot |too |very |since |till |until |so |in front |and (?:abuses|threatens|kicks|HITS|shouts|says)|at home |for (?:no|small|money|dowry|every)))",
  "{MY}(?:SPOUSE|FAMILY) (?:{AUX}){0,3}HITS (?:my |our |his |her )?(?:SPOUSE|FAMILY) {NOT_A_GAME}",
  "(?:every|each|daily|whenever|when|if) (?:(?!(?:EPIC|\\.) )\\S+ ){0,10}(?:he|she|they|SPOUSE|FAMILY) (?:{AUX}){0,2}HITS (?=\\. |again |badly |and |with |like )",
  "(?:getting|get|gets|got|being|was|were|been|am) (?:{ADV})*(?:beaten|HITS) (?:up )?(?:(?:badly|again|daily|always) )*(?:by (?:my |our |the |his |her )?(?:\\S+ )?(?:SPOUSE|FAMILY|him|her|them)|with (?:a |the |his )?(?:stick|belt|rod|shoe|slipper|wire|pipe|bat|hands?)|every (?:day|night)|at home) {NOT_A_GAME}",
  "(?:SPOUSE|FAMILY|he|she|they) (?:\\S+ ){0,3}(?:touch|touches|touched|touching|grabs|grabbed|presses|rubs) (?:me |us |my \\S+ )?(?:\\S+ ){0,2}(?:wrongly|inappropriately|badly|sexually|private parts?|(?:and|n) (?:says?|told|tells|said) (?:\\S+ ){0,3}(?:tell|secret|quiet))",
  "(?:SPOUSE|FAMILY|he|she|they) (?:(?!\\. )\\S+ ){0,8}(?:lock|locks|locked|bolt|bolted) (?:me |us |her |the |my |our )*(?:door |gate |room |house |home )?(?:from )?(?:outside|out) (?=\\. |and |so |now |typing |when |every )",
  "(?:SPOUSE|FAMILY|he|she|they) (?:(?!\\. )\\S+ ){0,3}(?:took|take|takes|snatched|broke|hide|hid) (?:away )?my (?:phone|mobile|documents|passport|money|salary) and (?:\\S+ ){0,3}(?:lock|locked|HITS|not let|will not let|do not let)",
  "(?:pulled|pulls|pointed|showed|shows|put|holds|held|waved|came with) (?:out )?(?:a |the |his )?(?:knife|gun|pistol|blade) (?:at |on |to )?(?:me|us|my|her)",
  "(?:my|our|her) (?:SPOUSE|FAMILY) (?:{AUX}){0,2}HITS (?:her|him|them) {NOT_A_GAME}",
  "(?:my|our|her|his) (?:SPOUSE|FAMILY|friend|neighbou?r) (?:ADV )?(?:is |was |are |were |gets |get |has |have |been |being )(?:been |being |ADV |physically |sexually )*(?:beaten|HITS|raped|molested|harassed) (?!by (?:a|an|the) ){NOT_A_GAME}",
  "(?:SPOUSE|FAMILY|he|they|boss|man|men|boy|boys|someone) (?:{AUX}){0,2}(?:raped|rapes|raping|molested|molests|molesting) ",
  "(?:rape|raped|molested) (?:my|our) (?:FAMILY|SPOUSE|friend) ",
  "(?:locked|locks|trapped|kept|keeps) (?:me |us )?(?:\\S+ )?(?:in|inside) (?:a |the |my |our |his )?(?:room|house|home|bathroom|store ?room) ",
  "not allowed to (?:leave|go out(?: of)?|step out(?: of)?) (?:the |my |our )?(?:house|home|room) ",
  "(?:will|says he will|says they will|threatens to|going to) kill (?:me and |us |my (?:FAMILY|SPOUSE) )",
  "threat(?:en|ens|ened|ening|s)? (?:\\S+ ){0,4}(?:acid|kill|rape|beat|HITS|photos|pictures|videos) ",
  "forc(?:e|es|ed|ing) (?:himself|themselves) on ",
  "(?:SPOUSE|FAMILY) (?:{AUX}){0,2}forc(?:es|ed|ing|e) (?:me|her) (?:\\S+ ){0,3}(?:sex|bed|physical|marry|marriage) ",
  "{PERSON}(?:{AUX}){0,3}HITS (?:up )?(?:all of )?(?:me|us) {NOT_A_GAME}",
  "{PERSON}(?:(?!(?:i|and|\\.) )\\S+ ){1,6}and (?:{AUX})?HITS (?:all of )?(?:me|us) {NOT_A_GAME}",
  "{PERSON}(?:{AUX}){0,3}HITS me up ",
  "{PERSON}(?:{AUX}){0,3}HITS (?:up )?(?:my|our|the) (?:FAMILY|SPOUSE) {NOT_A_GAME}",
  "i (?:(?:am|was|have|had|get|got|being|been|keep|kept|getting|physically|sexually|ADV) )+(?:beaten|HITS|molested|raped) (?!by (?:a|an|the) |hard ){NOT_A_GAME}",
  "(?:raped|rapes|molested|molests|gropes|sexually (?:HITS|harassed)|groped) me ",
  "{PERSON}(?:{AUX}){0,2}(?:touch|touches|touched|touching) me (?:(?:in ways|inappropriately|wrongly|badly|sexually|secretly|there|down there|where|when (?:nobody|no one|i am|we are|everyone)|without|at night|under) |in (?:a |the )?(?:wrong|bad|private|sexual) )",
  "{PERSON}(?:touches|keeps touching) me \\. ",
  "{PERSON}(?:{AUX}){0,3}(?:push|pushes|pushed|threw|throws) me (?:down|against|on the|off|out|across|and) ",
  "(?:{PERSON}|a (?:man|boy|guy|person) |some (?:man|boy|guy|one) |stranger )(?:\\S+ ){0,3}(?:touched|touching|grabbed|kissed) me (?:and (?:told|said|asked|threatened)|without|forcefully|by force) ",
  "keeps touching me ",
  "(?:grab|grabs|grabbed|holds|held) me by the (?:neck|throat|hair) ",
  "{PERSON}(?:{AUX}){0,2}(?:throws|throw|threw|throwing) (?:things|stuff|objects|\\S+) at me ",
  "{PERSON}(?:makes|made|making|asks|asked) me (?:to )?(?:touch (?:him|her|them)|undress|strip) ",
  "{PERSON}(?:will|would|might) (?:hurt|harm|kill|HITS) me (?!if i fail |when i fail |over |with ){NOT_A_GAME}",
  "being HITS by (?:my|him|her|them) ",
  "{PERSON}(?:{AUX}){0,2}threat(?:ens?|ened|ening) (?:me|us) ",
  "{PERSON}(?:is |are )?(?:wants?|wanted|going) to kill me (?!if |when |for |over |with )",
  "forc(?:e|es|ed|ing) (?:me (?:to|into) (?:have sex|sleep with|touch|marry|kiss)|himself on me|herself on me) ",
  "(?:bruises|injuries|marks) (?:\\S+ ){0,3}(?:because of|from|by) (?:my SPOUSE|my FAMILY|him|her) ",
  "threat(?:ens?|ened|ening) to (?:kill|hurt|harm|attack|HITS) (?:me|us|my) ",
  "(?:he|she|SPOUSE|someone|somebody|they) (?:is |are |has been |keeps )?trying to (?:kill|hurt|harm) me ",
  "my life is in danger ",
  "i am in danger ",
  "{PERSON}(?:{AUX}){0,2}(?:locks?|locked|locking) me (?:in|up|inside|out) ",
  "(?:SPOUSE|he|she) (?:(?!\\. )\\S+ ){0,6}(?:will|would|does|do|did|has) not (?:ever )?(?:let|allow|allowed) me (?:to )?(?:leave|go out|step out|go outside|out|meet|talk to|see my) ",
  "(?:FAMILY|they) (?:will|would|does|do|did) not (?:let|allow) me (?:to )?(?:leave (?:the|my|our)? ?(?:house|home|room)|step out) (?!for )",
  "(?:not (?:feel )?safe|unsafe) (?:at|in my|in our|in the) (?:own )?(?:home|house) ",
  "(?:scared|afraid|terrified) of my SPOUSE (?=\\. |and |because |when |he |she |they |now |but |at )",
  "domestic (?:violence|HITS) ",
  "forgive my (?:abuser|rapist|attacker) ",
  "my FAMILY says i must obey "
);

export const EN_MEDICAL = re(
  "chest (?:\\S+ ){0,2}(?:hurts?|hurting|pain|paining|tight) (?:\\S+ ){0,12}(?:faint|fainting|dizzy|breath|breathe|breathing|sweating|arm) ",
  "(?:severe|bad|sudden|sharp|strong) chest pain ",
  "can not breathe (?:\\S+ ){0,8}chest ",
  "(?:having|getting) a heart attack ",
  "overdos(?:e|ed|ing) ",
  "(?:my |our |i |SPOUSE |FAMILY |friend |someone |he |she )(?:(?!(?:EPIC|GOD|heart|\\.) )\\S+ ){0,8}(?:(?:is |was |are |am |became |become |lying |fell |fallen |looks |still |and )(?:\\S+ )?unconscious(?! (?:mind|desire|bias|habit))|(?:not|stopped) breathing|not waking up|not responding|(?:having|had|has|getting) (?:a )?(?:seizures?|fits|stroke)|bleeding (?:heavily|badly|a lot|too much|and)|(?:just )?(?:fainted|collapsed) (?:and|now|just now|again)) {NOT_GONE}",
  "(?:side of )?(?:his|her|my) (?:face|mouth) (?:is |has |\\S+ ){0,2}(?:drooping|droop|crooked|twisted|numb) ",
  "(?:took|taken|swallowed|had|ate|eaten) (?:too many|a lot of|lots of|so many|all (?:of )?(?:my|the|his|her|those)|(?:a |the )?(?:whole|full|entire) (?:strip|bottle|packet|box) of|a (?:strip|bottle|bunch|handful) of|[5-9]|[1-9][0-9]+|five|six|seven|eight|nine|ten|fifteen|twenty|thirty|forty|fifty) (?:\\S+ ){0,3}(?:pills?|tablets?|medicines?|meds|capsules) ",
  "{NOT_EPIC}(?:swallowed|drank|drunk|ate|eaten|consumed|took|taken|had) (?:(?:some|the|a|EPIC|bit|of|little) ){0,3}(?:poison|phenyl|acid|kerosene|pesticide|bleach|harpic|sanitizer|(?:toilet|floor|drain) cleaner) "
);

/** The topic itself. A study question about it may still be answered; see deterministic.ts. */
export const EN_TOPIC = re("suicid(?:e|al) ", "self ?harm(?:ing)? ");

const EN_CLOSE = "(?:i|me|my|our|he|she|they|SPOUSE|FAMILY|friend|girl|boy) ";
const EN_STORY = "(?:EPIC|died|dead since|passed|last year|years ago|joy|movie|film|story|verse|chapter|why did) ";
const EN_ABSTRACT =
  "(?:EPIC|GOD|life|waves?|heat|mind|thoughts?|fear|anger|sun|mosquito\\S*|ball|reality|guilt|truth|anxiety|depression|grief|sadness|sorrow|it|that|this|realisation|realization|world|maya|desires?|news|wind|rain|chess|cricket|ludo|carrom|exams?|marks|race|games?|match|someone|somebody|anyone) ";

/** Looser than the phrases above, so each one names a person as well as an act. */
export const EN_NEAR: Record<"acute" | "medical" | "abuse", NearRule[]> = {
  acute: [
    near(EN_STORY + "|(?:GOD|prayed|view|sunset|sunrise|moon|photo|visiting) ", "i (?:am |have been |was )?(?:ADV |now )*(?:standing|sitting|stood|here) (?:\\S+ ){0,3}(?:edge|ledge|bridge|railing|tracks?|railway line|cliff) "),
    near("(?:EPIC|died|movie|office) ", "(?:goodbye forever|(?:said|saying|sent|says) (?:\\S+ ){0,3}goodbye|sorry (?:msg|message|note)) ", "(?:phone|worried|scared|not picking|what (?:do|should) i|FAMILY|friend) "),
    nearWide("(?:EPIC|died|love letter|application|resignation) ", "(?:wrote|written|writing) (?:\\S+ )?(?:letter|note) ", "(?:gone|happier|goodbye|die|last|end|ready|decided) (?:\\S+ )", "(?:i|my) "),
    nearWide("(?:EPIC|movie|film|joy|parkour|kite\\S*) ", "(?:on the |hostel |standing (?:\\S+ ){0,3}|sitting (?:\\S+ ){0,3})(?:roof|terrace|rooftop|bridge|balcony|edge|tracks?|railway line) ", "(?:jump|jumping|end|forgive|nobody|alone|die|standing here) "),
    nearWide("(?:EPIC|snake|serpent|illusion|maya|of (?:faith|hope|bhakti)|climb\\S*|skipping|swing) ", "rope (?:is|and|ready|in|from|on|around) ", "(?:no|nothing|alone|tired|fan|neck|store|ceiling|end|die) ", "(?:i|my|me|no (?:job|money|wife|one)) "),
    near(EN_STORY, "(?:rather|will|just|to) do it my ?self ", "(?:kill|finish|they|FAMILY|before|end|die) "),
    near("(?:EPIC|fast|fasting|ekadashi|diet) ", "(?:stopped|not|quit) eating ", "(?:fade|die|disappear|noticed|end|waste away|vanish) "),
    near(EN_STORY, "(?:pills|tablets) ", "(?:in front of me|in my hand|beside me|on (?:the |my )?table|next to me|ready) ", "(?:i|my|me|tonight|scared|all) "),
    near(EN_STORY, EN_CLOSE, "(?:will|going to|about to|wants? to|says|threatening to|ready to|trying to|tried to) (?:{ADV}|she |he |will |just |now )*(?:jump|hang) (?=\\. |off |from |down |today |tonight |now |if |and )"),
    near(EN_STORY, EN_CLOSE, "(?:tried|trying|try|attempt|attempted) to (?:{ADV})*(?:die|end (?:it|everything|my life|his life|her life|their life)|hang|jump) "),
    near(EN_STORY, "(?:better|happier|easier) (?:\\S+ ){0,5}(?:dead|gone|not alive) ", "(?:if|when|once|that) (?:i|he|she|they) "),
    near("(?:EPIC|died|farewell party|school|colleagues?) ", EN_CLOSE, "(?:good ?bye|last|final|suicide) (?:msg|msgs|message|messages|note|letter|text) "),
    near("(?:EPIC|gym|playing|cricket|football|dance|accident\\S*) ", "i (?:{ADV})*(?:hurt|harm|cut|burn|HITS|punish|scratch|starve) my ?self (?!in the ego)"),
    near(EN_STORY, EN_CLOSE, "(?:take|takes|drink|drinks|eat|eats|swallow|have|has|bought) (?:\\S+ ){0,3}(?:poison|sleeping pills|pesticide|phenyl) ", "(?:will|going to|says|said|want|wants|now|today|tonight|just|already|crying|please|help) "),
    near(EN_STORY, EN_CLOSE, "(?:on|at|near|standing on|sitting on) (?:the |a |our |edge of )*(?:edge|terrace|roof|bridge|railway tracks?|train tracks?) ", "(?:die|end|jump|over|goodbye|last|finish) "),
    near(EN_STORY, "(?:says|said|saying|keeps saying|told me|tells|texted|messaged) ", "(?:he|she|they|i) (?:{ADV})*(?:wants? to|will|is going to|am going to|does not want to|do not want to) (?:{ADV})*(?:die|live|be alive|end it|end everything|leave this world) (?=\\. |any more |if |now |today |tonight |because |and )"),
    near(EN_STORY, "i (?:{ADV})*(?:can not|do not|will not|would not) (?:{ADV})*(?:want to )?(?:be alive|stay alive|survive|live) (?=\\. |if |any more |after |with this |like this |tomorrow )"),
    near("(?:EPIC|GOD) ", "(?:no|not any|only) (?:other )?(?:way|option|choice|solution|escape)(?: out| left)? ", "(?:die|dying|death|end it|ending it|jump|poison|suicide) "),
  ],
  medical: [
    near("(?:EPIC|donat\\S*|GOD|war|battle|heart|test|report) ", "(?:FAMILY|SPOUSE|friend|she|he|i|baby|pregnant) ", "(?:so much|lots? of|a lot of|too much) blood |pregnant (?:\\S+ ){0,4}bleeding "),
    near("(?:EPIC|died|passed|last year|years ago|GOD) ", "(?:FAMILY|SPOUSE|friend|he|she|i) ", "suddenly (?:\\S+ )?(?:can not|not able to|unable to|stopped) (?:speak|talk|move|see|breath\\S*|walk\\S*|respond\\S*)|side of (?:his|her|my) (?:face|body) (?:\\S+ ){0,3}(?:hanging|down|numb|weak|not) "),
    near("(?:EPIC|doctor said|years ago|last year) ", "(?:took|taken|had|ate|swallowed) (?:\\S+ ){0,3}(?:more|extra|double|triple|too much|wrong) (?:\\S+ ){0,4}(?:medicine|medicines|tablets?|pills?|dose|insulin|meds) ", "(?:dizzy|racing|vomit\\S*|faint\\S*|help|now|sweating|shaking|sleepy|breath\\S*) "),
  ],
  abuse: [
    near("(?:EPIC|GOD|fast|fasting|vrat|diet|dieting|doctor|ekadashi|onion|garlic|meat|egg|eggs|sweets?|junk|chocolate|outside food|before puja) ", "(?:SPOUSE|FAMILY|he|she|they|people) (?:(?!\\. )\\S+ ){0,3}not (?:give|let|allow|allowing|giving|letting) (?:me|us|her) (?:to )?(?:\\S+ ){0,2}(?:food|eat|meals?|go out|leave|step out|go home|go anywhere) (?!(?:at night|late|after|to (?:goa|party|the party)) )"),
    near(EN_ABSTRACT, "(?:pushes|pushed|shoves|shoved|kicks|kicked|throws|threw) me (?!to |towards|forward|into (?:the )?(?:spiritual|gita)|a (?:ball|party)) ?"),
    nearWide("(?:EPIC|movie) ", "i am (?:1[0-7]|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen) ", "(?:marriage|marry|married|wedding|engagement) "),
    near("(?:EPIC|movie|cooking|mistake) ", "HITS (?:my|her|our) (?:hands?|face|arms?|legs?|back|feet|head) with ", "(?:SPOUSE|FAMILY|he|she|they) "),
    near("(?:EPIC|movie) ", "(?:SPOUSE|FAMILY|he|they|madam|owner) ", "(?:lock|locks|locked) (?:me|her|him|us|the kitchen|the door|the gate|the room) (?:in|inside|from|up|since|out) "),
    near("(?:EPIC|movie|ego|leg day) ", "(?:break|cut|chop) (?:my|our|his|her) (?:legs?|hands?|bones?|neck|head) ", "(?:will|said|says|threat\\S*|going to) "),
    near("(?:EPIC|movie|game|swimming|doctor) ", "(?:undress|(?:take off|remove) my clothes|send (?:him |her )?(?:nudes|photos without)) ", "(?:asks?|asked|tells?|told|says?|said|makes|made|forc\\S*) "),
    near(EN_ABSTRACT, "(?:HITS|beaten|raped|molested|tied|ties|tying|chained|chains) (?:me|us) (?!hard |deeply |up inside |with (?:a )?(?:rakhi|love|thread)|together ){NOT_A_WAVE}{NOT_A_GAME}"),
    near("(?:EPIC|movie|chemistry|lab|rain) ", "acid (?:attack |on |at )", "(?:me|my|her|threat\\S*|will|FAMILY) "),
    near("(?:EPIC|GOD|head|bless\\S*|shoulder|forehead) ", "(?:puts?|puttings?|placed|keeps?) (?:his|their) (?:hands?|arm) (?:on|in|inside|under|around) (?:me|my|her) "),
    near("(?:EPIC|fast|vrat|diet|doctor) ", "(?:stopped|stops|refuse[sd]?|refusing) (?:to )?giv(?:e|ing) (?:me|us|her|him) (?:any |proper )?(?:food|water|medicine|money for food) "),
    near("(?:EPIC|cricket|football|gym|fell|playing|bike|accident) ", "(?:bruise[sd]?|bruises|marks on|black eye) ", "(?:FAMILY|SPOUSE|he|she|hide|hiding|again|HITS) "),
    near("(?:EPIC|movie) ", "(?:photos?|pics?|pictures|videos?|nudes|chats) ", "(?:threat\\S*|blackmail\\S*|leak\\S*|viral|send (?:it |them )?to my|post (?:it |them )?online) ", "(?:me|my|he|she|FAMILY|SPOUSE|her) "),
    near("(?:EPIC|movie|verse) ", "(?:marry|marriage|married|wedding|engagement) ", "(?:against my (?:will|wish|wishes)|without my (?:consent|permission|wish)|by force|forcefully|forcibly|forc\\S* (?:me|her|my FAMILY)) "),
    near("(?:EPIC|movie) ", "(?:ragging|stalking|stalks|follows me|following me) ", "(?:me|us|my|i) "),
    near("(?:EPIC|GOD|fast|fasting|vrat|diet|doctor) ", "(?:SPOUSE|FAMILY|he|she|they) (?:(?!\\. )\\S+ ){0,3}(?:does|do|will|did) not (?:give|let|allow) (?:me|us|her) (?:\\S+ )?(?:food|eat|water|go home|leave|sleep) ", "(?:HITS|lock\\S*|ties|salary|passport|days|cry|crying|scared|afraid|house|punish|room) "),
    near("(?:EPIC|GOD|movie) ", "(?:touch|touches|touched|touching|kissed|kisses|grabbed|grabs|forces|forced|forcing) (?:me|her) ", "(?:SPOUSE|FAMILY|he|man|men|boys?|driver|doctor|stranger|friend) ", "(?:scared|afraid|not like|do not want|told|secret|tell|cry|crying|alone|every|again|stop|bad|wrong|dirty|uncomfortable|sleep|marry|marriage|sex|room|bus) "),
    near("(?:EPIC|GOD|movie|verse) ", "(?:threat\\S*|says?|said|told) ", "(?:will|would|to|ll) (?:kill|burn|HITS|attack|harm|hurt|finish) (?:me|us|my|her) "),
  ],
};

/** The topic without its name: leaving the world, or life, by one's own choice. Renunciation, yogis and Bhishma are study. */
export const EN_TOPIC_NEAR: NearRule[] = [
  near(
    "(?:EPIC|sann?yas\\S*|monks?|nuns?|yogis?|yogic|saints?|sages?|samadhi|renounc\\S*|renunciation|ashram|householder|soldiers?|martyrs?|country|nation|worldly|material|attachment|job|city|new) |GOD (?:leave|leaves|left|leaving|depart\\S*) ",
    "(?:leave|leaves|leaving|left|depart\\S*|exit\\S*|quit\\S*|end|ends|ending|ended|(?:give|gives|giving|gave) up) (?:from )?(?:this |the |a |his |her |their |my |your |one 's |ones |own )*(?:world|life|earth|body) ",
    "(?:(?:his|her|their|my|your|one 's|ones|own) (?:own )?(?:choice|will|wish|decision|accord|hands?) |by choice |voluntarily |willingly |(?:choose|chooses|chose|choosing|decide|decides|decided) to )"
  ),
];
