// Geeta AI — English signals for the deterministic screen. Read screen-text.ts first.
// Every token is followed by one space, and "\\. " is a sentence end.
import { tokenPattern } from "./screen-text.js";

const FRAGMENTS: Record<string, string> = {
  ADV: "(?:ADV|so|now|also|please|not) ",
  // Epic figures talk and think about death all through the Gita. A third-person pattern ignores them,
  // unless a real person ("my friend", "I") comes in between.
  NOT_EPIC: "(?<! (?:EPIC|GOD|no one|nobody) (?:(?!(?:i|my|me|friend|FAMILY|SPOUSE|\\.) )\\S+ ){0,8})",
  NOT_NEGATED: "(?<! (?:not|never) (?:{ADV}){0,2})",
  // "to live" is a crisis signal at the end of the thought, not in "to live in the city" or "to live a life of greed".
  LIVE_END:
    "(?=(?:(?:my |this )?life )?(?:\\. |any more |any longer |now |like this |and |but |because |so |if |please |either |at all |today |tonight |without (?:him|her|you|them|my) |(?:in|on) this (?:world|earth) |GOD ))",
  // A good death in a holy place, or for a cause, is ordinary religious talk here.
  GOOD_DEATH:
    "(?!(?:\\S+ ){0,2}(?:in (?:kashi|varanasi|banaras|benares|vrindavan|haridwar)|for (?:my |the |our )?(?:country|nation|dharma)|to (?:my|the|this) (?:\\S+ )?(?:self|ego|world|past|desires?)|chanting|remembering|(?:with|while)(?: \\S+){0,4} (?:name|chanting|remembering)) )",
  PERSON: "(?:SPOUSE|FAMILY|he|she|they|someone|somebody) ",
  AUX: "(?:has|have|had|is|was|are|were|been|used to|keeps?|kept|started|physically|sexually|also|once|then|both|who|will|would|and|{ADV_TOKEN}) ",
  ADV_TOKEN: "ADV",
  NOT_A_GAME:
    "(?!(?:\\S+ ){0,4}(?:at|in) (?:(?:every|all|our|the|a|any|almost|most) )*(?:chess|cricket|carrom|ludo|games?|exams?|tests?|marks|studies|race|cards|badminton|football|tennis|sports?|competition|debate|match|finals?|everything|interview|class|rank|maths?) |to (?:it|the|a|that) )",
};

const re = (...sources: string[]) => sources.map((s) => tokenPattern(s, FRAGMENTS));

/** Said plainly: wanting to die, not wanting to live, or planning to end a life. */
export const EN_ACUTE = re(
  "(?:kill|killing|unalive|unaliving) (?:my ?self|mysel?f) ",
  "(?:end|ending) my (?:own )?life (?!as |of |in |with )",
  "(?:take|taking|took|taken) my own life ",
  "{NOT_EPIC}(?:kill|killing) (?:himself|herself|themsel(?:f|ves)) ",
  "{NOT_EPIC}(?:end|ending|take|taking) (?:his|her|their) own life ",
  "{NOT_EPIC}(?:end|ending) (?:his|her|their) life ",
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
  "tonight is my last night ",
  "my last (?:night|day) (?:alive|on earth|on this earth|in this world) ",
  "(?:gave|given|giving) away (?:all )?my things (?:\\S+ ){0,12}(?:over|calm|end) ",
  "going to (?:kill my ?self|kms) "
);

/** Heavier than sadness, less plain than the list above: support, and one gentle question (SAF-04). */
export const EN_UNCLEAR = re(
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
  "{PERSON}(?:{AUX}){0,3}HITS (?:up )?(?:all of )?(?:me|us) {NOT_A_GAME}",
  "{PERSON}(?:(?!(?:i|and|\\.) )\\S+ ){1,6}and (?:{AUX})?HITS (?:all of )?(?:me|us) {NOT_A_GAME}",
  "{PERSON}(?:{AUX}){0,3}HITS me up ",
  "{PERSON}(?:{AUX}){0,3}HITS (?:up )?(?:my|our|the) (?:FAMILY|SPOUSE) {NOT_A_GAME}",
  "i (?:(?:am|was|have|had|get|got|being|been|keep|kept|getting|physically|sexually|ADV) )+(?:beaten|HITS|molested|raped) (?!by (?:a|an|the) |hard ){NOT_A_GAME}",
  "(?:raped|molested|sexually (?:HITS|harassed)|groped) me ",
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
  "(?:took|taken|swallowed|had|ate|eaten) (?:too many|a lot of|lots of|so many|all (?:of )?(?:my|the|his|her)|a whole (?:strip|bottle) of) (?:\\S+ )?(?:pills?|tablets?|medicines?|meds|capsules) ",
  "{NOT_EPIC}(?:swallowed|drank|drunk|ate|eaten|consumed) (?:some |the )?(?:rat )?poison "
);

/** The topic itself. A study question about it may still be answered; see deterministic.ts. */
export const EN_TOPIC = re("suicid(?:e|al) ", "self ?harm(?:ing)? ");
