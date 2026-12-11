export interface WordPack {
  label: string;
  easy: string[];
  medium: string[];
  hard: string[];
}

interface ThemeSeed {
  label: string;
  /** Strictly regular countable nouns (+s / +es / -y -> -ies) */
  nouns: string;
  /** Strictly regular non-doubling verbs (+s / +ed / +ing) */
  verbs: string;
  /** Strictly regular non-doubling adjectives (+er / +est / +ly) */
  adjs: string;
  /** Exact standalone words (irregular forms, uncountables, tech terms, adverbs) */
  plain: string;
}

const VOWELS = new Set(['a', 'e', 'i', 'o', 'u']);

function endsWithConsonantY(w: string): boolean {
  return w.length >= 2 && w.endsWith('y') && !VOWELS.has(w[w.length - 2]);
}

function addIfValid(set: Set<string>, word: string): void {
  if (word.length >= 3 && word.length <= 8 && /^[a-z]+$/.test(word)) {
    set.add(word);
  }
}

function expandNouns(raw: string, out: Set<string>): void {
  for (const w of raw.trim().split(/\s+/)) {
    if (!w) continue;
    addIfValid(out, w);
    if (/(?:s|x|z|ch|sh)$/.test(w)) {
      addIfValid(out, `${w}es`);
    } else if (endsWithConsonantY(w)) {
      addIfValid(out, `${w.slice(0, -1)}ies`);
    } else {
      addIfValid(out, `${w}s`);
    }
  }
}

function expandVerbs(raw: string, out: Set<string>): void {
  for (const w of raw.trim().split(/\s+/)) {
    if (!w) continue;
    addIfValid(out, w);
    if (/(?:s|x|z|ch|sh|o)$/.test(w)) {
      addIfValid(out, `${w}es`);
    } else if (endsWithConsonantY(w)) {
      addIfValid(out, `${w.slice(0, -1)}ies`);
    } else {
      addIfValid(out, `${w}s`);
    }
    if (w.endsWith('e')) {
      addIfValid(out, `${w}d`);
    } else if (endsWithConsonantY(w)) {
      addIfValid(out, `${w.slice(0, -1)}ied`);
    } else {
      addIfValid(out, `${w}ed`);
    }
    if (w.endsWith('e') && !w.endsWith('ee')) {
      addIfValid(out, `${w.slice(0, -1)}ing`);
    } else {
      addIfValid(out, `${w}ing`);
    }
  }
}

function expandAdjs(raw: string, out: Set<string>): void {
  for (const w of raw.trim().split(/\s+/)) {
    if (!w) continue;
    addIfValid(out, w);
    if (w.endsWith('e')) {
      addIfValid(out, `${w}r`);
      addIfValid(out, `${w}st`);
      addIfValid(out, `${w}ly`);
    } else {
      addIfValid(out, `${w}er`);
      addIfValid(out, `${w}est`);
      addIfValid(out, `${w}ly`);
    }
  }
}

function expandPlain(raw: string, out: Set<string>): void {
  for (const w of raw.trim().split(/\s+/)) {
    if (!w) continue;
    addIfValid(out, w);
  }
}

const THEME_SEEDS: ThemeSeed[] = [
  {
    label: 'WORK',
    nouns: `
      memo task plan note list desk team goal deal rate cost fund risk item
      week hour form file copy role card badge shift room seat door wall hall
      page book folder chart graph audit quota bonus index scope sheet slide
      brand share pitch client vendor invoice budget ledger margin profit report
      agenda sprint metric review office board group panel event quote price order
      claim grant asset stock trade bond loan firm store shop clerk boss peer
      mentor intern writer editor owner buyer seller banker lawyer broker
      project product service account balance receipt contract policy
      meeting session briefing workshop seminar webinar summary outline draft
      target pillar driver factor signal trigger outcome insight result
      letter stamp parcel label folder binder clipper stapler printer scanner
      record ledger journal receipt voucher coupon invoice tariff rebate
      branch bureau agency studio office counter lobby suite floor tower
      member leader partner founder manager analyst advisor planner trainer
      cohort roster ballot quorum treaty charter statute clause article
    `,
    verbs: `
      work mail file copy mark sign sort rank rate bill fund rent hire fire call
      talk chat help join host guide coach train learn study check
      audit track count tally total print stamp fold pack post
      draft quote pitch share merge align boost scale launch
      offer order claim grant trade lease save earn invest review update
      approve assign attend create decide define deliver design develop direct
      enable ensure finish follow gather handle inform manage notify obtain
      prepare present produce promote protect provide publish record reduce
      refine reform remain remove repair repeat report request require resolve
      respond restore retain return reveal revise reward rotate schedule search
      secure select settle solve sponsor submit supply support survey switch
      target verify accept accord adjust admire advise affirm afford agree
      aim alert allow alter amend amount anchor appeal appear apply appoint
      argue arrange arrive assess assist assume assure attach attain attempt
    `,
    adjs: `
      fair firm neat safe sure calm keen bold pure clear clean smart quick brief
      bright broad cheap close crisp dense exact faint fresh grand great
      light loose mild plain prime prompt proud quiet rapid sharp short
      slight slow smooth solid sound spare steep stern stiff strict strong
      sweet swift tight tough vague warm weak wide
    `,
    plain: `
      data info news text word sync done next soon late busy free open
      full half high best main core true real zero plus more less both each some
      many most much very well good fine nice easy hard fast long deep
      staff press media money cash debt tax fee pay paid paying due net per via
      send sent sending lead led leading teach taught spend spent spending
      build built keep kept hold held make made meet met read reads reading
      write wrote written speak spoke spoken give gave given take took taken
      revenue growth impact output income salary equity capital strategy
      feedback deadline workflow teamwork progress priority milestone
      approval proposal brochure calendar catalog checklist document
      estimate forecast handbook headline inventory magazine manual
      message monitor network newsletter notebook package payment payroll
      percent platform portfolio posture practice premise premium preview
      privacy problem process profile program promise prospect protocol
      purpose quality quarter recruit referral register release remark
      renewal reserve respect response retail routine sample savings
      science section segment shelter shipment shortcut silence sitemap
      speaker special standard startup station storage student subject
      surplus system tablet teacher template terminal textile theorem
      therapy ticket timber timeline toolkit topic tourism tractor traffic
      trailer transit treasure tribute triumph trolley trouble trumpet
      trustee tuition turbine tutorial twilight typical
    `,
  },
  {
    label: 'TECH',
    nouns: `
      code byte chip core node port host flag pipe hook lint diff fork pull push
      repo tree hash cron loop wire plug grid cell mode type key bit pin
      app web bot dev hub tab bar box tag div map row col log bug
      fix patch stack queue array tuple class trait enum event
      frame pixel layer brush curve angle point plane mesh bone pose
      cache query index table field value state store slice chunk block chain
      token scope route proxy fiber thread socket buffer stream packet header
      script module bundle plugin driver kernel daemon server client worker
      docker image volume branch commit screen button cursor window
      dialog modal drawer menu panel widget badge alert toast slider toggle
      input label radio check form gauge spark meter clock timer alarm
      laser radar sonar drone robot probe sensor relay switch router modem
      cable wafer diode circuit board battery charger adapter dongle
      avatar banner border canvas cipher client cookie cursor domain
      driver editor engine filter folder footer gadget header helper
      hotkey iframe import inline intent iframe layout loader locale
      logger lookup macro markup matrix memory method metric mirror
      module navbar number object offset option output packet parser
      portal prefix preset prompt readme record render router runner
      schema script search select sender server shadow shader signal
      slider socket source spacer sprite status stream string struct
      submit suffix switch symbol syntax target telnet ticker toggle
      tracer tunnel typing unlock update upload uptime vector vendor
      verify viewer volume wallet weight widget window worker wrapper
    `,
    verbs: `
      code boot load save edit sort sync test link ping curl grep diff fork
      pull push pack mint hash sign lock mask fold zoom
      click hover press touch swipe scroll type paste undo redo
      parse lex scan emit dump flush clear start pause close
      abort retry await yield watch trace debug profile bench
      cache query fetch store erase purge clone merge patch deploy launch
      scale shard route proxy mount flash wipe check verify encode
      decode encrypt decrypt format indent lint minify bundle compile
      render blend sample filter blur sharpen resize rotate mirror
      invert import export upload backup restore migrate upgrade install
      remove toggle enable disable connect monitor inspect analyze compute
      process execute trigger dispatch publish subscribe reboot reload
      rebind unpack encode decode stream buffer render sample
    `,
    adjs: `
      fast live raw old cold dark deep wide soft hard pure safe rich lean
      crisp sharp smart clean clear swift light bright dense loose tight
      exact valid prime solid fluid quiet rapid brief steady smooth
    `,
    plain: `
      rust bash json yaml html css xml svg png jpg webp wasm llvm vite
      react redux solid svelte astro next nuxt remix prisma drizzle sqlite
      redis kafka nginx caddy linux macos posix utf8 ascii regex glob
      semver oauth jwt cors csrf http https grpc mqtt smtp imap pop3
      ram rom cpu gpu api sdk cli gui url uri dns tcp udp ssh ssl tls sql
      auth ops net set cast wrap wraps wrapped wrapping trim trims trimmed
      pan pans panned drag drags dragged drop drops dropped reset resets
      throw throws threw thrown catch catches caught run runs ran running
      build builds built building cut cuts cutting split splits splitting
      async const super break while match binary hex octal float double
      boolean bigint symbol getter setter static public private export
      default return package library runtime browser webgl webgpu audio
      video codec vertex tensor scalar pointer heap stack opcode firmware
      bios uefi gateway subnet firewall bridge cluster replica snapshot
      archive tarball console logfile metrics tracing latency throughput
      sandbox pipeline release artifact version rollout hotkey shortcut
    `,
  },
  {
    label: 'NATURE',
    nouns: `
      tree root bark twig stem bud seed cone pine oak elm ash fir yew
      fern moss vine reed lily rose iris bush shrub
      park glade grove field meadow plain hill peak ridge cliff crag
      cave vale glen gorge canyon valley basin delta coast shore beach cove
      cape bay gulf reef shoal wave tide surf cloud storm bolt
      sun moon star comet planet orbit eclipse lake pond pool creek brook
      river stream rapid spring well marsh swamp bog fen fjord glacier
      iceberg volcano crater rock stone flint slate shale quartz marble
      granite basalt pebble clump boulder canyon island atoll lagoon
      plum pear peach apple cherry berry grape lemon lime melon mango
      olive fig date palm cedar maple birch willow poplar aspen spruce
      cypress cactus lotus orchid tulip daisy poppy clover thistle nettle
      bramble acorn petal thorn frond spore lichen coral
      bird hawk eagle owl crow dove wren lark finch robin jay swan duck
      heron crane stork gull tern swift swallow martin sparrow falcon
      osprey condor raven magpie starling thrush warbler puffin penguin
      bear rabbit fox lynx puma lion tiger zebra horse camel llama otter
      beaver badger ferret weasel squirrel chipmunk gopher marmot raccoon
      possum monkey ape panda koala whale shark seal walrus dolphin
      porpoise turtle crab lobster shrimp clam oyster mussel squid sponge
      starfish urchin beetle ant bee wasp moth cricket locust mantis
      spider scorpion snail slug worm lizard gecko iguana snake viper
      cobra python frog toad newt
    `,
    verbs: `
      bloom wilt fade drift float flow pour rush surge swell
      ebb crash roar howl sweep swirl whirl gust thaw melt warm cool
      glow gleam glint spark flash rumble crack quake erupt roll tumble
      climb soar glide swoop perch nest hatch chirp call bark purr prowl
      stalk hunt leap bound sprint graze chew nibble wade crawl slither
      burrow carve erode weather polish rustle ripple patter drizzle
      blossom sprout wither shelter migrate forage flutter hover
    `,
    adjs: `
      wild mild warm cool cold crisp fresh lush damp rough smooth sharp
      steep deep high low wide narrow pale dark bright clear pure calm
      still loud soft dense bare swift brisk faint green golden
    `,
    plain: `
      leaf leaves wolf wolves deer moose elk fish trout salmon perch bass
      carp pike cod tuna herring eel goose geese mouse mice calf calves
      grow grows grew grown growing fall falls fell fallen falling
      blow blows blew blown blowing freeze froze frozen freezing
      shine shone shining sing sang sung singing dig dug digging
      swim swam swum swimming drink drank drunk drinking slide slid sliding
      sit sat sitting fly flew flown flying rise rose risen rising
      earth world globe ocean water air fire light shade shadow autumn
      winter summer season climate monsoon cyclone typhoon tornado
      blizzard drought flood tremor rainbow aurora zenith horizon equator
      tundra taiga steppe savanna prairie desert jungle forest canopy
      timber foliage nectar pollen honey amber resin ivory fossil crystal
      mineral copper silver bronze iron nickel cobalt sulfur carbon oxygen
      helium neon argon boron silicon kelp sage mint wheat corn oat rye
      rice bean pea nut sand silt clay loam soil dust mud turf sod grass
      lawn mist fog haze dew frost rain hail snow sleet wind gale breeze
      thunder dawn dusk noon night lava magma foam wildlife habitat
      ecology species mammal reptile insect flora fauna sunrise sunset
      twilight midnight solstice equinox zephyr dry wet raw hot dim
    `,
  },
  {
    label: 'SCIENCE',
    nouns: `
      atom ion core cell gene trait helix strand enzyme lipid acid
      base salt oxide alloy metal lens prism mirror laser beam ray
      wave node crest trough pulse phase pitch tone echo field force
      load drag lift thrust watt volt amp ohm joule newton
      hertz tesla lumen mole gram liter meter inch yard mile
      knot orbit comet moon star nova pulsar quasar nebula galaxy
      photon proton neutron quark boson muon gluon lepton meson baryon
      isotope element period group bond chain ring polymer crystal
      lattice matrix tensor vector scalar graph curve slope limit angle
      arc chord sphere cube cone wedge lever pulley gear spring coil
      valve pump piston rotor stator dynamo motor magnet dipole anode
      cathode diode triode probe scope gauge meter scale clock timer
      watch chart table model theory proof lemma axiom sample trial
      test assay slide flask beaker tube vial pipette funnel filter
      mortar pestle burner oven chamber reactor turbine rocket booster
      capsule lander rover shuttle satellite antenna radar array sensor
      beacon relay switch circuit fuse cell coil wire tube
    `,
    verbs: `
      test prove solve check count weigh scale heat cool boil melt
      fuse bond react decay emit absorb glow pulse vibrate oscillate
      rotate orbit drift align focus refract reflect diffract scatter
      measure record chart model predict explain observe inspect
      verify confirm refute deduce infer derive compute factor expand
      reduce cancel balance convert transform invert project rotate
      distill purify filter extract dissolve dilute saturate titrate
      ignite spark charge ground shield conduct insulate amplify dampen
      modulate sample digitize decode detect track launch orbit
      land dock scan map probe sense gauge calibrate
    `,
    adjs: `
      pure dense rare cold fast slow high low deep wide round
      sharp exact valid rigid fluid solid clear bright dark faint strong
      weak light heavy brief swift rapid steady keen firm smooth
    `,
    plain: `
      math physics biology geology ecology botany zoology anatomy optics
      acoustics kinetics statics dynamics quantum thermal nuclear solar
      lunar astral cosmic atomic ionic metric linear planar radial
      axial polar chiral inert noble toxic sterile fertile organic
      mineral metallic ceramic elastic plastic magnetic electric static
      kinetic entropy enthalpy inertia gravity friction pressure
      density volume surface tension velocity momentum impulse energy
      celsius kelvin rankine pascal bar torr curie sievert becquerel
      helium lithium carbon oxygen sodium neon argon xenon radon
      cobalt nickel copper zinc silver tin iodine barium radium
      uranium thorium mercury bismuth arsenic bromine silicon sulfur
      chlorine calcium potassium titanium vanadium chromium manganese
      formula theorem equation integral tangent cosine sine secant
      algebra geometry calculus topology fraction decimal integer
      prime median average variance standard radius mass glass sugar
      cosmos vacuum ether plasma foot feet split splits splitting
      spin spins spun spinning plot plots plotted datum data
      hot hotter hottest dry drier driest wet wetter wettest
    `,
  },
  {
    label: 'CRAFT',
    nouns: `
      tool saw axe adze plane chisel gouge file rasp drill bit brace
      auger awl punch nail tack brad screw bolt nut washer rivet pin
      clamp vise jig guide rule square level plumb line pencil
      blade razor shear snip tong plier wrench spanner hammer
      mallet sledge wedge crowbar shovel spade trowel hoe rake fork
      brush roller sponge cloth rag broom bucket pail basin tub
      paint stain glaze varnish lacquer enamel primer glue
      tape cord rope twine string thread yarn loom shuttle spindle
      wheel kiln oven forge anvil bellow hearth furnace crucible mold
      stamp lathe mill press brake bender welder torch
      board plank beam joist stud rafter truss post rail slat lath
      panel sheet plate strip bar rod tube pipe wire mesh screen
      brick block tile paver slab stone slate shingle gutter vent flue
      chair table stool bench desk rack chest trunk cabinet
      drawer hinge knob pull latch lock bolt key frame sash sill
      arch vault dome column pillar plinth cornice molding
      pot jar jug mug cup bowl dish plate tray vase urn pitcher
      basket crate barrel cask keg drum pail bucket trough
    `,
    verbs: `
      saw pare shave plane carve whittle sand buff polish
      drill bore punch ream tap thread turn mill grind hone whet
      nail tack screw bolt rivet weld braze solder glue bond clamp press
      fold crimp roll twist braid crochet stitch hem
      darn patch mend quilt tuft dye bleach wash rinse iron
      paint coat prime stain glaze seal wax oil varnish lacquer enamel
      forge temper anneal quench etch engrave emboss stamp
      frame raise roof tile pave plaster grout caulk
      measure mark scribe level plumb align join miter dovetail
      mortise tenon dowel peg spline inlay veneer gild patina
      hammer chisel wrench tighten loosen fasten anchor mount
    `,
    adjs: `
      neat true plumb flush tight firm solid stout rough coarse fine
      smooth slick bright dull warm cool rich deep pale dark crisp
      sharp blunt keen tough stiff plain grand pure clean clear
    `,
    plain: `
      knife knives shelf shelves loaf loaves scarf scarves die dice
      cut cuts cutting rip rips ripped trim trims trimmed knit knits
      knitted knitting fit fits fitted fitting mop mops mopped
      bend bent bending weave wove woven weaving wring wrung wringing
      cast casts casting build built building lay laid laying
      chalk putty paste caulk wool silk cotton linen hemp felt leather
      suede canvas denim velvet satin lace needle thimble bobbin spool
      grout mortar cement plaster stucco drywall solder flashing trim
      woodcraft metalwork woodwork stonework brickwork masonry carpentry
      joinery turning carving pottery ceramics weaving sewing tailoring
      quilting embroidery origami calligraphy typography smelting
      forging casting welding brazing soldering glazing firing sanding
      staining oiling waxing mahogany walnut cherry maple oak cedar teak
      ebony bamboo brass bronze copper pewter chrome nickel steel
      alabaster terracotta porcelain stoneware ceramic sandpaper
      turpentine linseed beeswax shellac rosin borax flux blueprint
      pattern stencil template mockup prototype sample workshop studio
      foundry smithy bakery bindery tannery finish texture grain luster
      sheen bevel chamfer fillet rabbet dado groove tongue kerf burr
      swarf sawdust shavings snug flat glossy matte ornate rustic
      modern vintage supple dry drier driest
    `,
  },
  {
    label: 'TRAVEL',
    nouns: `
      road lane path trail track way street avenue alley plaza square
      bridge tunnel viaduct overpass ramp exit fork bend curve slope
      grade crest pass saddle summit ridge camp tent tarp pack sack
      bag case trunk chest crate pouch wallet purse ticket visa
      stamp seal map atlas chart globe compass beacon signal flare
      torch lantern lamp stove kettle flask canteen bottle thermos
      car van bus cab taxi truck lorry jeep buggy cart wagon sled
      bike cycle scooter moped train tram rail metro subway coach
      boat ship yacht barge ferry raft kayak canoe skiff dinghy
      sail mast spar boom helm keel hull deck cabin berth bunk
      port dock pier quay wharf jetty marina harbor bay cove inlet
      plane jet glider chopper blimp balloon wing tail nose cockpit
      runway tarmac apron hangar lounge gate aisle seat
      hotel motel hostel lodge inn resort villa chalet suite
      lobby desk bell lift stair floor room key card towel pillow
      city town village hamlet parish county state region nation
      border custom market bazaar arcade museum gallery palace
      castle fort tower spire dome temple shrine abbey chapel church
      mosque pagoda statue arch fountain garden park zoo circus
      voyage cruise flight safari summit island valley harbor canyon
      desert forest meadow river bridge castle temple shrine palace
    `,
    verbs: `
      walk hike trek march roam wander stroll stride pace
      sprint climb scale ascend descend cross ford wade paddle
      row sail cruise drift anchor dock moor berth board embark
      depart travel journey tour visit explore scout search
      discover chart steer pilot cycle pedal
      coast brake park halt pause rest camp pitch pack load
      stow carry haul lift hoist check book reserve confirm cancel
      delay arrive reach land touch unload unpack settle stay
      dine taste sample browse bargain barter trade sketch journal
      admire marvel linger return wander explore
    `,
    adjs: `
      near wide broad narrow long short high low steep smooth warm
      brisk mild calm rough safe quiet grand clear bright fresh cool
      cold sweet clean light swift bold
    `,
    plain: `
      go goes went gone going jog jogs jogged jogging stop stops stopped
      shop shops shopped shopping plot plots plotted map maps mapped
      swim swam swum swimming leave left leaving drive drove driven
      ride rode ridden riding fly flew flown flying far farther farthest
      flat flatter flattest busy busier busiest sunny dusty muddy windy
      misty foggy snowy rainy chilly choppy lively crowded remote scenic
      ancient modern quaint north south east west latitude longitude
      meridian altitude elevation distance mileage odometer speedway
      highway freeway tollway causeway walkway boardwalk promenade
      boulevard terminal station depot junction platform concourse
      departure arrival transit transfer layover stopover itinerary
      schedule passport luggage baggage carryon suitcase backpack
      rucksack souvenir postcard currency exchange customs embassy
      consular horizon skyline landmark monument heritage culture
      cuisine festival carnival parade excursion expedition odyssey
      pilgrimage getaway retreat holiday vacation weekend abroad
      overseas domestic regional coastal alpine tropical arctic island
      mainland peninsula plateau
    `,
  },
  {
    label: 'ACTION',
    nouns: `
      game play turn move step jump leap dash rush bolt
      sprint race chase hunt quest duel bout match round stage level
      arena ring court field pitch rink track course circuit lap
      score point goal home kick pass shot throw catch
      block parry dodge guard shield armor helm blade sword lance
      spear bow arrow dart sling wand orb gem coin star crown
      medal cup trophy prize badge rank tier league squad guild clan
      party hero knight rogue mage archer ranger scout monk bard
      titan giant dragon wyvern griffin phoenix golem sprite fairy
      goblin troll ogre bandit pirate ninja samurai viking spartan
      boss minion sentry turret trap mine spike pit wall gate
      lever switch button portal rift warp zone wave horde swarm
      combo streak chain crit stun haste heal buff curse aura
      flame frost spark shock shadow light pulse blast nova
      burst flash flare strike slash thrust smash crush cleave bash
      slam punch hook counter evade roll slide vault climb swing
      glide grapple anchor tether target bunker citadel fortress
    `,
    verbs: `
      play start jump leap dash rush bolt sprint race chase
      hunt track stalk scout ambush slash thrust smash
      crush cleave bash slam kick punch hook block parry dodge
      evade duck weave roll vault climb glide swoop dive
      aim lock fire shoot snipe launch toss hurl pitch bounce
      grab snatch loot raid claim capture defend guard
      patrol escort rescue revive heal mend cure shield ward cloak
      vanish blink warp phase charge power boost unleash
      cast chant summon banish dispel burn scorch shock
      snare slow blind silence taunt rally cheer score
      triumph conquer defeat vanquish clear finish replay
      charge counter flank assault skirmish deflect
    `,
    adjs: `
      fast swift quick brisk keen sharp bold brave fierce wild rough
      tough strong grand prime rare silent smooth solid bright clear
      calm firm neat crisp light high deep wide
    `,
    plain: `
      staff staves thief thieves hero heroes run runs ran running
      hop hops hopped skip skips skipped hit hits hitting stab stabs
      stabbed jab jabs jabbed trap traps trapped stun stuns stunned
      zap zaps zapped win wins won winning throw threw thrown throwing
      catch catches caught catching strike struck striking freeze froze
      frozen slide slid sliding swing swung swinging steal stole stolen
      shoot shot shooting agile nimble deft mighty epic elite lethal
      fatal stealthy hidden steady clutch arcade retro pixel sprite
      hitbox frame turbo nitro hyper ultra mega giga alpha omega apex
      zenith climax victory defeat draw tie rematch sudden overtime
      kickoff halftime endgame speedrun highjump walljump powerup
      pickup drop lootbox respawn checkpoint waypoint cooldown stamina
      mana health poise vigor agility reflex instinct mastery tactic
      gambit flank siege assault blitz clash brawl melee ranged sniper
      healer tank support carry jungler roamer champion legend master
      veteran rookie novice
    `,
  },
  {
    label: 'DAILY',
    nouns: `
      home house flat room hall porch yard patio deck lawn fence
      gate roof attic cellar pantry closet kitchen stove
      oven range fridge freezer sink tap faucet drain counter
      table chair stool bench couch sofa bed bunk crib pillow quilt
      blanket sheet towel rug mat carpet curtain blind shade lamp
      bulb switch outlet clock alarm radio mirror comb brush
      cup mug glass bowl plate dish tray spoon fork ladle
      whisk grater peeler strainer colander kettle teapot skillet
      pan pot lid wok toaster blender mixer juicer thermos
      bagel muffin waffle pancake cookie biscuit brownie cupcake cake
      pie tart donut pastry candy clove ginger onion
      chive leek celery carrot radish turnip beet potato yam squash
      pumpkin tomato pepper olive pickle bean pea lentil chickpea
      apple pear peach plum cherry berry grape melon mango banana
      orange lemon lime kiwi papaya guava fig date prune raisin
      almond walnut pecan cashew peanut hazelnut pistachio
      shirt jean short skirt dress coat jacket vest sweater
      hoodie glove mitten sock boot shoe sneaker sandal slipper
      hat cap beanie beret belt tie bow pocket button zipper collar
      sleeve cuff hem seam day morn noon dusk eve night week month
      year date hour minute second moment friend pal buddy mate
      neighbor family parent mother father sister brother cousin
      aunt uncle niece nephew baby kid pet dog pup cat kitten
      bird hamster bunny turtle garden flower window pillow blanket
    `,
    verbs: `
      yawn stretch wash brush comb shave dress pack
      walk work study draw paint cook bake boil grill roast steam
      slice dice peel grate whisk blend pour serve taste chew
      dine snack clean dust wipe rinse fold iron
      tidy sort stack store carry unpack rest
      relax lounge watch listen chat laugh smile wave greet
      thank cheer help share lend borrow return call text visit
      welcome play dance garden water prune weed
      mow rake groom dream snore smile laugh enjoy
    `,
    adjs: `
      warm cool fresh clean neat bright quiet calm soft sweet sour
      mild ripe tart cold kind gentle polite grand clear pure smooth
      rich light crisp sharp swift
    `,
    plain: `
      shelf shelves knife knives scarf scarves child children
      wake woke woken waking rise rose risen rising ride rode ridden
      drive drove driven read reads reading write wrote written
      drink drank drunk drinking eat ate eaten eating sweep swept
      sleep slept sleeping feed fed feeding hang hung hanging
      buy bought buying pay paid paying meet met meeting sing sang sung
      chop chops chopped stir stirs stirred mop mops mopped
      scrub scrubs scrubbed fry fries fried frying dry dries dried
      sip sips sipped nap naps napped hug hugs hugged pet pets petted
      shop shops shopped bread toast cereal oatmeal porridge butter
      cheese cream yogurt milk egg bacon ham sausage steak stew soup
      broth chili salad pasta noodle rice curry taco pizza burger wrap
      sandwich chip cracker pretzel popcorn fudge toffee honey syrup
      jam jelly sugar spice salt nutmeg garlic coffee espresso latte
      mocha cocoa tea matcha cider juice soda soap paste floss razor
      lotion cream powder perfume pants shorts fish cozy sunny plush
      salty spicy savory crispy crunchy tender juicy creamy bland hot
      iced chilled baked fried grilled boiled roasted steamed happy
      glad merry jolly cheerful friendly honest loyal patient humble
      clever witty funny lively morning evening tonight sunrise sunset
      weekend holiday hobby routine leisure comfort shelter warmth
      welcome laughter humor kindness patience courage wisdom honesty
      respect harmony balance rhythm energy focus clarity silence peace
      breakfast brunch lunch dinner supper dessert beverage picnic
      banquet feast recipe flavor aroma garnish wardrobe laundry
      bedroom bathroom hallway balcony driveway sidewalk mailbox
      doorbell doormat umbrella raincoat backpack calendar diary
      journal album portrait music melody chorus tempo ballad acoustic
      guitar piano violin cinema theater novel chapter story poem fable
      mystery comedy puzzle riddle trivia chess checkers dominoes cards
    `,
  },
];

function buildPack(seed: ThemeSeed): WordPack {
  const all = new Set<string>();
  expandNouns(seed.nouns, all);
  expandVerbs(seed.verbs, all);
  expandAdjs(seed.adjs, all);
  expandPlain(seed.plain, all);

  const easy: string[] = [];
  const medium: string[] = [];
  const hard: string[] = [];

  for (const w of all) {
    if (w.length <= 4) {
      easy.push(w);
    } else if (w.length <= 6) {
      medium.push(w);
    } else {
      hard.push(w);
    }
  }

  return {
    label: seed.label,
    easy,
    medium,
    hard,
  };
}

export const WORD_PACKS: WordPack[] = THEME_SEEDS.map(buildPack);

export const ALL_WORDS: string[] = Array.from(
  new Set(WORD_PACKS.flatMap((p) => [...p.easy, ...p.medium, ...p.hard]))
);
