// The themes a send can carry, read from its subject and preheader only
// (boards don't store the email body). A theme says what the words are about;
// it never affects a score. Matching is in src/lib/themes.ts, on normalized
// text: lowercase, straight quotes, no * ^ or trademark marks, and without the
// brand's own name (so "Bed Bath & Beyond" is not about beds).

export const THEME_GROUPS = {
  offer: 'Offer',
  occasion: 'Occasion',
  message: 'Message',
  product: 'Product',
} as const;

export type ThemeGroup = keyof typeof THEME_GROUPS;
export const THEME_GROUP_KEYS = Object.keys(THEME_GROUPS) as ThemeGroup[];

export interface ThemeRule {
  /** Shown on the page and used as the theme's identity. */
  label: string;
  group: ThemeGroup;
  pattern: RegExp;
}

const rule = (group: ThemeGroup, label: string, pattern: RegExp): ThemeRule => ({ group, label, pattern });

// "Percent off" is not here: it comes from the discount parser (lib/themes.ts).
export const PERCENT_OFF = 'Percent off';

export const THEME_RULES: readonly ThemeRule[] = [
  // Offer
  rule('offer', 'Sale', /(?<!\bfor )\bsales?\b/),
  rule('offer', 'Dollars off', /\$\d[\d,]* off\b|\b(?:save|take) (?:up to |an extra )?\$\d/),
  rule('offer', 'Price point', /\bunder \$\d|\$\d[\d.,]* (?:and|&|or) (?:under|less|up)\b|\b(?:from|only|just|starting at|as low as|for) \$\d/),
  rule('offer', 'Free shipping', /\bfree (?:\S+ ){0,2}(?:shipping|delivery)\b|\bships? free\b/),
  rule('offer', 'Free gift', /\bfree (?:\S+ ){0,2}gift\b|\bgift with (?:any |your )?(?:\S+ )?purchase\b|\bgwp\b/),
  rule('offer', 'Buy one, get one', /\bbogo\b|\bbuy (?:one|1|two|2|three|3),? (?:&|and |\+ ?)?get\b|\bb\dg\d\b/),
  rule('offer', 'Sitewide', /\b(?:site|store)[ -]?wide\b|\b(?:off|on) (?:almost |nearly )?everything\b/),
  rule('offer', 'Clearance', /\bclearance\b|\bwarehouse sale\b|\bsample sale\b|\bmarkdowns?\b|\boutlet\b/),
  rule('offer', 'Rewards & cash back', /\brewards?\b|\bcash ?back\b|\b(?:bonus|double|triple|\dx) points\b|\bearn (?:\S+ )?cash\b|\bcash for every\b|\b(?:get|score|super|store) cash\b/),
  rule('offer', 'Promo code', /\b(?:use|with|promo|coupon|your) code\b|\bcode:|\bcoupons?\b/),
  rule('offer', 'Pay over time', /\beasy pays?\b|\bpay over \d|\b0% interest\b|\b(?:monthly|interest-free) payments?\b/),
  rule('offer', 'Gift cards', /\be-?gift(?: ?cards?)?\b|\bgift ?cards?\b/),

  // Occasion
  rule('occasion', 'Halloween', /\bhalloween\b|\btrick or treat\b/),
  rule('occasion', 'Veterans Day', /\bveterans day\b/),
  rule('occasion', 'Thanksgiving', /\bthanksgiving\b|\bfriendsgiving\b|\bturkey day\b/),
  rule('occasion', 'Black Friday', /\bblack friday\b|\bbfcm\b/),
  rule('occasion', 'Cyber Week', /\bcyber\b/),
  rule('occasion', 'Green Monday', /\bgreen monday\b/),
  rule('occasion', 'Christmas', /\bchristmas\b|\bxmas\b|\bsanta\b|\bstocking stuffers?\b|\bdec(?:ember|\.)? 2[45]\b|\b12 days of\b/),
  rule('occasion', 'Hanukkah', /\bhanukkah\b|\bchanukah\b/),
  rule('occasion', 'Holiday season', /\bholidays?\b|\bfestive\b|\bseason of gift/),
  rule('occasion', 'New Year', /\bnew year'?s?\b|\bnye\b/),
  rule('occasion', "Valentine's Day", /\bvalentine'?s?\b|\bgalentine/),
  rule('occasion', "Mother's Day", /\bmother'?s'? day\b/),
  rule('occasion', "Father's Day", /\bfather'?s'? day\b/),
  rule('occasion', 'Memorial Day', /\bmemorial day\b/),
  rule('occasion', 'July 4th', /\b(?:4th of july|july 4(?:th)?|fourth of july)\b/),
  rule('occasion', 'Labor Day', /\blabor day\b/),
  rule('occasion', 'Back to school', /\bback[ -]to[ -](?:school|college|campus)\b/),
  rule('occasion', 'Birthday', /\bbirthday\b/),
  rule('occasion', 'Weddings', /\bweddings?\b|\bbridal\b|\bbridesmaids?\b/),

  // Message
  rule('message', 'Deadline', /\bends? (?:\S+ )?(?:today|tonight|tomorrow|soon|at midnight|in \d+|sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b|\b(?:last|final) (?:chance|call|day|days|hours?|minutes?)\b(?! gifts?)|\bhours? left\b|\bdays? left\b|\btoday only\b|\bmidnight\b|\bdon't miss\b|\balmost (?:over|gone)\b|\bhurry\b|\bbefore (?:it's|they're) (?:gone|too late|over)\b|\btime(?:'s| is) (?:running out|ticking|almost up)\b|\blimited time\b|\bgoing fast\b|\bends now\b/),
  rule('message', 'Flash sale', /\bflash (?:sale|deals?)\b|\bdoorbusters?\b|\bdeals? of the day\b|\b(?:24|48|72)[ -]hours?\b(?! left)/),
  rule('message', 'Early access', /\bearly access\b|\bfirst (?:dibs|access|look)\b|\bsneak peek\b|\bpreview\b|\bbefore anyone\b/),
  rule('message', 'Members & exclusives', /\bmembers?(?:hip)?\b|\binsiders?\b|\bexclusives?\b|\bvip\b|\bloyalty\b/),
  rule('message', 'New arrivals', /\bnew arrivals?\b|\bjust (?:in|dropped|landed|arrived)\b|\bnew (?:in|collection|styles?|season|drop|colors?|pieces|looks?)\b|\bnow available\b|\bintroducing\b|\bmeet (?:the|our)\b|\bmajor drop\b|\bwhat's new\b|\bnewest\b|\bhave arrived\b|\bnew launch\b/),
  rule('message', 'Back in stock', /\bback in stock\b|\brestock(?:ed|s)?\b|\bthey're back\b|\bit's back\b/),
  rule('message', 'Best sellers', /\bbest[ -]?sell(?:er|ers|ing)\b|\btop[ -]rated\b|\bmost[ -](?:loved|wanted|popular)\b|\bfan favorites?\b|\bcustomer favorites?\b/),
  rule('message', 'Gifting', /(?<!\bfree (?:\S+ ){0,2})\bgift(?!s?[ -]?cards?)(?:s|ed|ing|able|ables)?\b|\bgiftees?\b/),
  rule('message', 'Last-minute', /\blast[ -]minute\b|\bstill time\b|\bprocrastinat/),
  rule('message', 'Delivery cutoff', /\border (?:by|today|now|soon|before|in time)\b|\b(?:arrives?|delivered|delivery|get it|here|ships?|there) (?:by|before|in time)\b|\bin time for\b|\bexpedited\b|\brush shipping\b|\b(?:shipping|order|delivery) (?:deadline|cutoff)\b|\bguaranteed? delivery\b/),
  rule('message', 'Stores & pickup', /\bin[ -]stores?\b|\bstore (?:pickup|hours|near)\b|\blocal store\b|\bcurbside\b|\bpick ?up\b(?! where)|\bbopis\b/),
  rule('message', 'Personalized items', /\bpersonali[sz]ed\b(?! (?:recos?|recommendations?|picks|offers?|deals?))|\bmonogram(?:med|s)?\b|\bengrav(?:ed|ing|able)\b|\bcustomi[sz]ed?\b/),
  rule('message', 'App', /\b(?:the|our|in[ -]|download the) ?app\b|\bapp[ -](?:exclusive|only)\b/),
  rule('message', 'Reviews', /\breviews?\b|\b(?:5|five)[ -]stars?\b/),
  rule('message', 'Cart & browse reminders', /\b(?:left|waiting) in your (?:cart|bag|basket)\b|\bleft (?:something|this|it) behind\b|\bstill (?:thinking|interested)\b|\bforget something\b/),

  // Product
  rule('product', 'Diamonds', /\bdiamonds?\b/),
  rule('product', 'Rings', /\b(?:engagement|wedding|diamond|promise|eternity|bridal|gold|select|stacking) rings?\b|\brings\b|\bring settings?\b/),
  rule('product', 'Watches', /\bwatches\b/),
  rule('product', 'Gold & silver', /\b\d{2}k\b|\bgold (?:jewelry|styles?|chains?|necklaces?|hoops?|earrings?|bracelets?|rings?|gifts?)\b|\b(?:sterling )?silver (?:jewelry|styles?)\b|\bselect gold\b/),
  rule('product', 'Gemstones', /\bgemstones?\b|\bsapphires?\b|\bemeralds?\b|\brub(?:y|ies)\b|\ble vian\b|\bpearls?\b/),
  rule('product', 'Jewelry', /\bjewel(?:ry|s)\b|\bnecklaces?\b|\bearrings?\b|\bbracelets?\b|\bpendants?\b/),
  rule('product', 'Sweaters & knits', /\bsweaters?\b|\bcashmere\b|\bknits?\b|\bknitwear\b|\bcardigans?\b|\bhoodies?\b|\bsweatshirts?\b|\bfleece\b/),
  rule('product', 'Outerwear', /\bouterwear\b|\bcoats?\b|\bjackets?\b|\bpuffers?\b|\bparkas?\b/),
  rule('product', 'Denim', /\bdenim\b|\bjeans\b/),
  rule('product', 'Dresses', /\bdresses\b|\b(?:party|midi|maxi|mini|holiday|little black) dress\b|\bgowns?\b/),
  rule('product', 'Tops & bottoms', /\bt-?shirts?\b|\btees\b|\bshirts?\b|\bblouses?\b|\bpants\b|\btrousers\b|\bskirts?\b|\bleggings\b|\bshorts\b/),
  rule('product', 'Sleepwear & intimates', /\bpajamas?\b|\bpjs?\b|\bsleepwear\b|\bloungewear\b|\bbras?\b|\bunderwear\b|\bpant(?:y|ies)\b|\bsocks\b|\brobes?\b|\blingerie\b/),
  rule('product', 'Activewear', /\bactivewear\b|\bworkout\b|\brunning\b(?! out| low)|\byoga\b|\btraining\b|\bathleisure\b/),
  rule('product', 'Shoes & boots', /\bshoes?\b|\bboots?\b|\bbooties\b|\bsneakers?\b|\bslippers?\b|\bheels\b|\bsandals?\b|\bloafers?\b/),
  rule('product', 'Bags & accessories', /\bhandbags?\b|\btotes?\b|\bbackpacks?\b|\bwallets?\b|\bpurses?\b|\baccessories\b|\bscar(?:f|ves)\b|\bbeanies?\b|\bluggage\b|\bsunglasses\b/),
  rule('product', 'Kids & baby', /\bkids?'?\b|\bbab(?:y|ies)\b|\btoddlers?\b|\blittle ones?\b/),
  rule('product', 'Toys & games', /\btoys?\b|\blego\b|\bboard games?\b|\bpuzzles?\b|\bdolls?\b/),
  rule('product', 'Beauty & skincare', /\bbeauty\b|\bskincare\b|\bmakeup\b|\bmascara\b|\blipsticks?\b|\bserums?\b|\bmoisturizers?\b|\bhair ?care\b|\blip (?:balm|gloss|kit)s?\b/),
  rule('product', 'Fragrance & candles', /\bfragrances?\b|\bperfumes?\b|\bcolognes?\b|\bcandles?\b|\bscents?\b|\bwallflowers?\b/),
  rule('product', 'Bath & body', /\bbody (?:care|lotion|cream|wash)\b|\bhand soaps?\b|\blotions?\b|\btowels?\b/),
  rule('product', 'Furniture', /\bfurniture\b|\bsofas?\b|\bsectionals?\b|\bdining (?:table|chair|room)s?\b|\b(?:accent|office|desk) chairs?\b|\brecliners?\b/),
  rule('product', 'Bedding & mattresses', /\bbedding\b|\bmattress(?:es)?\b|\bsheets?\b|\bcomforters?\b|\bduvets?\b|\bpillows?\b|\bquilts?\b|\bthrow blankets?\b|\bblankets?\b/),
  rule('product', 'Decor & rugs', /\bd[eé]cor\b|\brugs?\b|\bcurtains?\b|\blighting\b|\bwreaths?\b|\bornaments?\b|\bwall art\b|\bchristmas trees?\b/),
  rule('product', 'Kitchen & cookware', /\bkitchen\b|\bcookware\b|\bbakeware\b|\bknives\b|\bair fryers?\b|\bstand mixers?\b|\bespresso\b|\bcoffee\b|\bdinnerware\b|\bglassware\b|\bbreville\b|\ble creuset\b|\ball-clad\b|\bstaub\b/),
  rule('product', 'Food & drink', /\brecipes?\b|\bchocolates?\b|\bcookies?\b(?! polic)|\bwine\b|\bsnacks?\b|\bpeppermint bark\b|\bcocktails?\b|\bdesserts?\b|\bbak(?:e|ing)\b|\bhostess\b/),
  rule('product', 'Tech & electronics', /\btvs?\b|\blaptops?\b|\bheadphones?\b|\bairpods\b|\bipads?\b|\bapple\b|\bvacuums?\b|\bdyson\b|\belectronics\b|\btech\b/),
  rule('product', 'Storage & organizing', /\borgani[sz](?:e|ed|er|ers|ing|ation)\b|\bstorage\b|\bcloset (?:systems?|storage|organi)/),
  rule('product', 'Outdoor & gear', /\bgear\b|\bcamping\b|\bhik(?:e|ing)\b|\bski(?:ing|s)?\b|\bsnowboard\w*\b|\bpatio\b|\bgrills?\b/),
  rule('product', 'Travel', /\bcruises?\b|\bflights?\b|\bhotels?\b|\bvacations?\b|\bgetaways?\b|\bsailings?\b/),
];
