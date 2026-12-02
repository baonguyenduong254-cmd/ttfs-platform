const SLOTS_PER_TIER = 4;
const TIER_COSTS = [20, 40, 65, 95];

// Branch rows hold display metadata, an ID prefix, and sixteen technologies in tier order.
// Technology rows hold a name, icon, trait, two bonuses, and a summary.
const FACTION_BRANCHES = {
  nation: [
    [
      "branch-biomech", "Symbiotic Biomech Weaving",
      "Red River & Siberian living exo-armor", "#91b69b", "nat-bio",
      [
        ["Red River Graft", "exo-core", "Living Fit", "+10% armor recovery", "+5% stride speed", "Red River weavers grow armor around the wearer's motion patterns."],
        ["Taiga Mycelium", "mycelial-mesh", "Spore Sense", "+12% repair speed", "+8% frost resistance", "Dormant taiga filaments wake wherever a frame begins to fracture."],
        ["Jade Carapace", "jade-shield", "Layered Guard", "+15% shield capacity", "+8% impact resistance", "Jade-colored scales spread a blow across the armor instead of one joint."],
        ["Lotus Scout Brood", "bio-drone", "Relay Flight", "+10% scout range", "+1 relay slot", "Lotus-shaped scouts carry wayfinding signals through flooded ruins."],

        ["Delta Tendon Loom", "gene-forge", "Reflex Weave", "+14% movement speed", "+10% dodge recovery", "River loom houses grow responsive tendons for frames that work on shifting mud."],
        ["Taiga Root Lattice", "mycelial-mesh", "Cold Repair", "+18% repair speed", "+12% frost resistance", "Braided taiga roots keep the frame mending through long frost cycles."],
        ["Terrace Guard Plates", "jade-shield", "Stepped Guard", "+20% shield capacity", "+10% stagger resistance", "Overlapping plates borrow the stepped geometry of old hillside terraces."],
        ["Lotus Echo Brood", "bio-drone", "Shared Senses", "+18% scout range", "+12% detection duration", "The brood shares each glimpse of a passing silhouette across its relay."],

        ["Red River Pulse Weave", "exo-thruster", "Adaptive Gait", "+20% stride speed", "+15% dodge recovery", "Pulse-driven tendons change their gait as a frame moves from riverbed to steep rock."],
        ["Siberian Winter Symbiont", "gene-forge", "Winter Mending", "+24% armor recovery", "+18% frost resistance", "A winter symbiont keeps damaged joints supple through a Siberian night."],
        ["Jade Lotus Mantle", "lotus-bastion", "Canopy Guard", "+25% shield capacity", "+15% nearby ally shielding", "Petal plates open into a canopy that shelters adjacent frames."],
        ["River Choir Brood", "harmonic-prism", "Brood Chorus", "+24% scout range", "+2 relay slots", "A chorus of living scouts keeps navigation open where rock blocks direct links."],

        ["Nine Rivers Exoskin", "exo-core", "Current Stride", "+28% stride speed", "+20% armor recovery", "A layered exoskin carries the wearer across the old delta's scattered channels."],
        ["Boreal Heartroot", "mycelial-mesh", "Root Reserve", "+32% repair speed", "+25% frost resistance", "A heartroot stores the resources a cadre needs to mend far from a settlement."],
        ["Porcelain Canopy", "lotus-bastion", "Linked Refuge", "+35% shield capacity", "+22% nearby ally shielding", "Nested porcelain petals join into a single shelter for the cadre."],
        ["Living Sovereign Frame", "sovereign-frame", "Living Regalia", "+35% armor recovery", "+30% linked ally shielding", "The living frame unites woven tendons, winter repair tissue, jade plates, and a scout choir."],
      ],
    ],
    [
      "branch-mandate", "Celestial Mandate & Logistics",
      "Space elevators & sub-glacial mass production", "#91b69b", "nat-man",
      [
        ["Pearl River Lift", "orbital-tether", "Tether Dispatch", "+10% cargo throughput", "+1 lift queue slot", "The Pearl River lift gives ground workshops a regular berth on the orbital line."],
        ["Baikal Cold Vault", "permafrost-grid", "Cold Reserve", "+12% resource storage", "-8% upkeep", "Under the Baikal shelf, frozen galleries hold a season of workshop reserves."],
        ["Delta Sluice Network", "sub-sluice", "Tidal Routing", "+10% supply reach", "+8% transfer speed", "Submerged locks carry supplies between delta settlements across the tidal cycle."],
        ["Jade Foundry Charter", "nano-lathe", "Common Tooling", "+10% fabrication speed", "-8% component cost", "Chartered foundries agree on common parts so field crews can share spares."],

        ["Equatorial Counterweight", "orbital-tether", "Balanced Lift", "+18% cargo throughput", "-10% lift energy demand", "Orbital crews pair rising and returning cargo to keep the lift in balance."],
        ["Baikal Vault Works", "seismic-anchor", "Anchored Works", "+18% resource storage", "+12% workshop uptime", "Deep anchors keep vault workshops level through seasonal shifts in the shelf."],
        ["Red River Underway", "sub-sluice", "Protected Transit", "+18% supply reach", "+12% transfer speed", "Below the reed beds, freight moves through linked sluices to inland workshops."],
        ["Celestial Workshop Register", "nano-lathe", "Verified Parts", "+18% fabrication speed", "-12% component cost", "A shared register lets workshops fit parts made on either end of the lift."],

        ["Celestial Freight Ring", "orbital-tether", "Continuous Transfer", "+24% cargo throughput", "+2 lift queue slots", "Ring berths move cargo directly between orbital ferries and the tether."],
        ["Boreal Forge Galleries", "permafrost-grid", "Deep Production", "+25% workshop uptime", "+20% resource storage", "Production galleries beneath the ice continue to work through surface closures."],
        ["Lotus Junction", "lotus-bastion", "Sheltered Exchange", "+25% supply reach", "+18% depot resilience", "A petal-roofed exchange gives river barges and orbital carriers a common transfer yard."],
        ["Jade Standard Works", "ferro-wall", "Interchangeable Stock", "+25% fabrication speed", "-18% component cost", "Workshops stamp each freight batch with a standard every regional yard can read."],

        ["Heavenly Corridor", "orbital-tether", "Priority Cargo", "+35% cargo throughput", "-20% transfer delay", "Priority freight runs from the delta dispatch desks to the highest ring berths."],
        ["Siberian Continuance Works", "permafrost-grid", "Winter Output", "+35% workshop uptime", "+28% resource storage", "Linked galleries share power and materials so regional output can survive a long winter."],
        ["Nine Delta Freeports", "sub-sluice", "Distributed Depots", "+35% supply reach", "+25% transfer speed", "Nine freeports keep the freight network open even as river channels shift."],
        ["Eternal Jade Mandate", "jade-shield", "Unified Allotment", "+40% fabrication speed", "+30% supply reach", "One allotment ledger connects the tether, cold vaults, river ports, and foundries."],
      ],
    ],
    [
      "branch-cryorail", "Cryo-Magnetic & Harmonic Warfare",
      "Permafrost rail-lances & sonic disruption", "#91b69b", "nat-cry",
      [
        ["Permafrost Field Coil", "rail-coil", "Cold Alignment", "+10% rail accuracy", "-8% coil recovery time", "Cold-stable coils keep the training range aligned as its ground freezes."],
        ["Amur Cryo-Lance", "cryo-lance", "Rime Mark", "+10% slow duration", "+8% chill buildup", "Lances from the Amur ranges leave a rime marker that the cadre can track."],
        ["Delta Echo Drum", "sonic-wave", "Echo Stagger", "+10% disruption radius", "+8% stagger duration", "Echo drums carry timed disruption pulses along old delta causeways."],
        ["Frostbed Anchor", "seismic-anchor", "Stable Emplacement", "+12% emplacement stability", "+8% recoil recovery", "Anchors keep mobile field mounts steady on fractured frostbeds."],

        ["Boreal Rail Set", "rail-coil", "Steady Coil", "+16% rail accuracy", "-12% coil recovery time", "Boreal coil crews keep their instruments steady during rapid temperature changes."],
        ["Blue Rime Lance", "cryo-lance", "Lingering Rime", "+18% slow duration", "+12% chill buildup", "Blue rime persists on marked frames long enough for a second cadre to act."],
        ["Bronze Bell Array", "harmonic-prism", "Matched Overtones", "+18% disruption radius", "+12% stagger duration", "Matched bells spread a pulse across terrain where individual signals fade."],
        ["Siberian Anchor Line", "seismic-anchor", "Anchored Arc", "+18% emplacement stability", "+12% traverse speed", "The anchor line links field mounts along the Siberian shelf."],

        ["White Steppe Rail", "kinetic-sabot", "Long Horizon", "+22% rail accuracy", "+15% effective range", "White Steppe range crews train for distant contacts across unbroken snowfields."],
        ["Taiga Stillness Lance", "cryo-lance", "Deep Rime", "+24% slow duration", "+18% chill buildup", "The lance leaves a still patch of rime wherever a moving formation crosses its field."],
        ["Lotus Dissonance Choir", "sonic-wave", "Spread Dissonance", "+25% disruption radius", "+18% stagger duration", "Lotus choirs hand a disturbance from one emitter to the next over broken ground."],
        ["Winter Range Spine", "permafrost-grid", "Linked Alignment", "+24% emplacement stability", "-18% coil recovery time", "Linked reference posts keep distant field mounts on the same timing cycle."],

        ["Glacier Crown Rail", "rail-coil", "Crown Alignment", "+32% rail accuracy", "+22% effective range", "Glacier Crown crews can transfer a tracked contact from one rail team to the next."],
        ["Stillwinter Lance", "cryo-lance", "Persistent Winter", "+34% slow duration", "+24% chill buildup", "Stillwinter fields hold their rime across repeated cadence changes."],
        ["Ninefold Resonance", "harmonic-prism", "Convergent Echoes", "+34% disruption radius", "+24% stagger duration", "Nine echo stations combine their readings and time their pulses against a shared beat."],
        ["Winter Mandate Singularity", "magnetar-core", "Winter Convergence", "+36% rail accuracy", "+30% disruption duration", "The winter network brings rime markers, rail teams, and harmonic choirs onto one cadence."],
      ],
    ],
  ],
  organization: [
    [
      "branch-wundertech", "Wunder-Tech Dimensional Physics",
      "Chronos-phase folding & hard-light shields", "#b8a2cf", "org-wun",
      [
        ["Rhine Phase Gate", "phase-shift", "Step Fold", "+10% phase range", "-8% phase recovery time", "Rhine institutes open brief folds between marked transit points."],
        ["Brussels Light Panel", "hard-light", "Projected Guard", "+12% shield capacity", "+8% cover duration", "Brussels laboratories project rigid light panels for field crews."],
        ["Alpine Clock Cell", "chronos-fold", "Stable Cadence", "+10% fold stability", "+8% timing tolerance", "Alpine clock cells keep small folds in step across isolated test stations."],
        ["Danube Void Lens", "void-sink", "Quiet Margin", "+10% field containment", "-8% energy demand", "Danube teams hold stray distortions at the edge of their observation field."],

        ["Rhine Fold Crossing", "phase-shift", "Relay Passage", "+18% phase range", "-12% phase recovery time", "Successive gates carry crews across a district using surveyed anchor points."],
        ["Strasbourg Light Vault", "hard-light", "Joined Guard", "+20% shield capacity", "+12% cover duration", "Neighboring light panels join into a continuous protective vault."],
        ["Geneva Twin Clock", "chronos-fold", "Split Cadence", "+18% fold stability", "+12% timing tolerance", "Paired clocks allow two fold teams to coordinate from separate stations."],
        ["Danube Null Baffle", "void-sink", "Damped Margin", "+18% field containment", "-12% energy demand", "A baffle calms the fold boundary so sensitive instruments can work beside it."],

        ["Continental Phase Relay", "phase-shift", "Linked Passage", "+25% phase range", "-18% phase recovery time", "A shared survey lets cross-border teams use the same phase reference points."],
        ["Union Aegis Vault", "hard-light", "Mobile Vault", "+26% shield capacity", "+18% cover duration", "The light vault moves with its crews while preserving their shared shelter."],
        ["Alpine Clock Parliament", "chronos-fold", "Clock Consensus", "+25% fold stability", "+18% timing tolerance", "Distributed stations reconcile timing drift while the passage remains open."],
        ["Null Horizon Chamber", "void-sink", "Captured Drift", "+25% field containment", "-18% energy demand", "A buffered chamber holds distortions until the surrounding field settles."],

        ["Rhine Fold Causeway", "phase-shift", "Sustained Passage", "+34% phase range", "-24% phase recovery time", "A chain of gates keeps a passage open for successive field rotations."],
        ["Lux Light Citadel", "hard-light", "Persistent Guard", "+35% shield capacity", "+25% cover duration", "Light panels reform around crews whenever a section of the citadel dims."],
        ["Continental Second Clock", "chronos-fold", "Clock Reserve", "+34% fold stability", "+24% timing tolerance", "An independent clock network takes over when the primary stations lose their cadence."],
        ["Ouroboros Chronos-Engine", "ouroboros", "Closed Fold Cycle", "+38% fold stability", "-30% phase recovery time", "A closed cycle keeps guard panels, transit gates, and clock stations synchronized."],
      ],
    ],
    [
      "branch-nanoswarm", "Gray-Matter & Strider Automation",
      "Programmable ferro-fluid & magnetar walkers", "#b8a2cf", "org-nan",
      [
        ["Ruhr Micro-Lathe", "nano-lathe", "Field Shaping", "+10% assembly speed", "-8% material use", "Compact Ruhr lathes reshape worn walker fittings during a field stop."],
        ["Ferrofluid Seed", "gray-tide", "Liquid Patch", "+12% repair speed", "+8% patch coverage", "Programmable ferrofluid settles into gaps and stiffens around damaged joints."],
        ["Baltic Strider Joint", "magnetar-core", "Balanced Step", "+10% walker stability", "+8% traverse speed", "Baltic joints steady a strider as its weight shifts across uneven ground."],
        ["Union Task Lattice", "quantum-eye", "Shared Tasks", "+1 automation queue slot", "+8% coordination range", "Independent crews can hand off repair assignments through a shared task register."],

        ["Ruhr Pattern Lathe", "nano-lathe", "Pattern Recall", "+18% assembly speed", "-12% material use", "Pattern memory lets a lathe reproduce fittings recorded by other workshops."],
        ["Iron Estuary Swarm", "gray-tide", "Flow Repair", "+18% repair speed", "+12% patch coverage", "A shallow flow of ferrofluid links scattered repair sites during a field rotation."],
        ["Magnetar Strider Core", "magnetar-core", "Load Balance", "+18% walker stability", "+12% traverse speed", "A central field keeps a loaded strider steady as individual feet search for purchase."],
        ["Strider Relay Court", "drone-hijack", "Task Handoff", "+2 automation queue slots", "+12% coordination range", "Relay crews pass inspection and maintenance jobs between striders as they move."],

        ["Continental Fabrication Loom", "nano-lathe", "Parallel Shaping", "+25% assembly speed", "-18% material use", "Paired lathes make different fittings from the same shared material reserve."],
        ["Gray Weir Swarm", "ferro-wall", "Flow Partition", "+25% repair speed", "+18% patch coverage", "Temporary partitions direct the swarm toward damaged crews and keep paths clear."],
        ["Valkyrie Strider Brace", "valkyrie-wing", "Slope Traverse", "+25% walker stability", "+18% traverse speed", "Extending braces give the strider a steady stance on broken terraces."],
        ["Union Swarm Conductor", "tesla-arc", "Synchronized Work", "+3 automation queue slots", "+18% coordination range", "One field signal coordinates independent swarms during large repair rotations."],

        ["Ruhr Form Archive", "nano-lathe", "Distributed Patterns", "+35% assembly speed", "-24% material use", "A shared archive keeps strider patterns available as mobile workshops disperse."],
        ["Continental Ferro Curtain", "ferro-wall", "Wide Repair Front", "+35% repair speed", "+25% patch coverage", "A broad curtain of programmable fluid can reform across several repair sites."],
        ["Magnetar Procession", "magnetar-core", "Formation Traverse", "+34% walker stability", "+24% traverse speed", "Linked cores let a procession of striders adjust its pace to the roughest crossing."],
        ["Gotterdammerung Gray-Tide", "gray-tide", "Common Repair Field", "+40% repair speed", "+30% walker stability", "Striders, lathes, and repair swarms share one fabric of maintenance assignments."],
      ],
    ],
    [
      "branch-helios", "Heliocentrism & Spire Beam Arrays",
      "Stratospheric needle spires & solar plasma optics", "#b8a2cf", "org-hel",
      [
        ["Adriatic Mirror Raft", "solar-mirror", "Morning Collection", "+10% solar yield", "+8% charge retention", "Rafts on the Adriatic turn with the morning light and feed the coastal grid."],
        ["Alpine Prism Bench", "prism-lens", "Clear Focus", "+10% beam accuracy", "+8% focus stability", "An Alpine bench holds calibration through rapid changes in sunlight."],
        ["Baltic Needle Footing", "spire-needle", "Spire Mooring", "+12% spire uptime", "+8% alignment recovery", "A flexible footing keeps the first needle spire aligned in Baltic winds."],
        ["Icarus Sight Glass", "icarus-lens", "Glare Reading", "+10% optical range", "+8% tracking speed", "Observation crews use sight glass to maintain a clear reading through intense glare."],

        ["Adriatic Mirror Chain", "solar-mirror", "Shared Charge", "+18% solar yield", "+12% charge retention", "A chain of coastal mirrors passes stored daylight between neighboring stations."],
        ["Alpine Split Prism", "prism-lens", "Divided Focus", "+18% beam accuracy", "+12% focus stability", "Separate paths let crews switch between survey optics and field projection."],
        ["Baltic Needle Crown", "spire-needle", "High Alignment", "+18% spire uptime", "+12% alignment recovery", "A raised crown keeps the optics clear as low clouds cross the Baltic."],
        ["Icarus Spectrum Lens", "x-ray-beam", "Spectrum Survey", "+18% optical range", "+12% tracking speed", "The spectrum lens reveals faults inside old spire panels before they fail."],

        ["Sunward Mirror Ring", "solar-mirror", "Cross-Border Yield", "+25% solar yield", "+18% charge retention", "The ring shares captured daylight between stations across several time zones."],
        ["Helios Focus Gallery", "prism-lens", "Shared Focal Plane", "+25% beam accuracy", "+18% focus stability", "Operators share the gallery so separate optical crews work from the same reference."],
        ["Stratospheric Needle Relay", "spire-needle", "High Relay", "+26% spire uptime", "+18% alignment recovery", "Needle relays hand work between spires as upper winds shift."],
        ["Icarus Plasma Aperture", "plasma-dome", "Plasma Buffer", "+25% optical range", "+18% tracking speed", "A luminous buffer steadies upper-air readings during charge swings."],

        ["Meridian Mirror Crown", "solar-mirror", "Extended Collection", "+34% solar yield", "+24% charge retention", "The crown follows the daylight boundary to keep the optical network supplied."],
        ["Helios Crown Prism", "prism-lens", "Crown Focus", "+34% beam accuracy", "+24% focus stability", "The crown prism maintains a common focal plane across the spire network."],
        ["Continental Needle Spine", "spire-needle", "Spire Continuity", "+35% spire uptime", "+24% alignment recovery", "Linked needle crowns share alignment data during violent upper-air shifts."],
        ["Heaven's Needle Apex", "icarus-lens", "Solar Convergence", "+40% solar yield", "+30% beam accuracy", "The apex joins mirror banks, focusing galleries, and high spires into a single daylight array."],
      ],
    ],
  ],
  united: [
    [
      "branch-kinetics", "Vanguard Kinetic & Rail-Ballistics",
      "Orbital drop exo-corps & hyper-velocity sabots", "#89b9d1", "uni-kin",
      [
        ["Liberty Drop Harness", "drop-pod", "Quick Egress", "-10% deployment time", "+8% landing stability", "The first orbital crews drill with a harness they can release while still moving."],
        ["Mesa Rail Coil", "rail-coil", "Mesa Alignment", "+10% rail accuracy", "-8% coil recovery time", "Mesa range crews align their coils against distant landmarks above the dust line."],
        ["Andean Sabot Jacket", "kinetic-sabot", "Clean Release", "+10% effective range", "+8% shot consistency", "Andean workshops issue a standard jacket for crews rotating through high-altitude ranges."],
        ["Condor Landing Fin", "condor-wing", "Glide Correction", "+12% landing stability", "+8% lateral control", "A folding fin helps orbital frames cross a turbulent landing corridor."],

        ["Liberty Drop Cradle", "drop-pod", "Cadre Egress", "-16% deployment time", "+12% landing stability", "A common cradle lets a whole cadre disembark in its assigned formation."],
        ["Frontier Rail Mount", "rail-turret", "Settled Traverse", "+18% rail accuracy", "-12% coil recovery time", "Frontier crews use a shared mount on field platforms scattered across the plains."],
        ["Pampas Tungsten Insert", "tungsten-rod", "Consistent Flight", "+18% effective range", "+12% shot consistency", "Pampas range crews track how standard inserts behave through shifting crosswinds."],
        ["Condor Vector Rig", "exo-thruster", "Vector Correction", "+18% landing stability", "+12% lateral control", "The rig lets a descending frame adjust its course when the planned approach closes."],

        ["Vanguard Orbital Cradle", "drop-pod", "Rolling Drop", "-22% deployment time", "+18% landing stability", "Orbital ferries cycle cradles through a shared descent queue."],
        ["Continental Rail Line", "rail-turret", "Linked Traverse", "+25% rail accuracy", "-18% coil recovery time", "Widely spaced rail crews share tracking references across the Vanguard line."],
        ["Andean Horizon Sabot", "kinetic-sabot", "Horizon Grouping", "+25% effective range", "+18% shot consistency", "High plateau crews keep common range records for teams moving between the Andes and the plains."],
        ["Condor Descent Wing", "condor-wing", "Wide Approach", "+25% landing stability", "+18% lateral control", "The descent wing opens a wider approach for frames arriving above rough terrain."],

        ["Republic Drop Corridor", "drop-pod", "Continuous Rotation", "-30% deployment time", "+24% landing stability", "A chain of marked corridors keeps orbital rotations moving through changing weather."],
        ["Vanguard Rail Chorus", "rail-coil", "Shared Tracking", "+34% rail accuracy", "-24% coil recovery time", "Range teams pass contact updates down the line without pausing their own tracking."],
        ["Continental Flight Standard", "tungsten-rod", "Cross-Range Calibration", "+34% effective range", "+24% shot consistency", "One flight standard keeps Vanguard range reports comparable across both continents."],
        ["Valkyrie Hyper-Drop", "valkyrie-wing", "Coordinated Descent", "-38% deployment time", "+30% landing stability", "Valkyrie frames descend as a cadre while orbit and ground crews share the same corridor data."],
      ],
    ],
    [
      "branch-panopticon", "Panopticon Quantum-C4ISR",
      "Predictive quantum optics & stealth aerospace", "#89b9d1", "uni-pan",
      [
        ["Chesapeake Quantum Eye", "quantum-eye", "Contact Correlation", "+10% detection range", "+8% tracking duration", "Bay observers pair distant readings to keep contacts visible through haze."],
        ["Sonora Shadow Skin", "stealth-cloak", "Low Signature", "+10% concealment duration", "-8% cloak recovery time", "A layered skin keeps scout silhouettes subdued against the bright Sonora basin."],
        ["Caribbean Relay Key", "drone-hijack", "Relay Recovery", "+10% relay range", "+8% recon uptime", "Relay crews recover drifting survey drones and return them to the island network."],
        ["Pampas Forecast Cell", "oracle-grid", "Path Forecast", "+10% forecast accuracy", "+8% update speed", "Pampas analysts project likely movement across wide stretches of open country."],

        ["Chesapeake Stereo Array", "quantum-eye", "Triangulated Contact", "+18% detection range", "+12% tracking duration", "Paired observations hold a contact track across a broken shoreline."],
        ["Sonora Night Mantle", "stealth-cloak", "Quiet Transit", "+18% concealment duration", "-12% cloak recovery time", "Night patrols cross exposed flats while the mantle blends their silhouettes into the terrain."],
        ["Antilles Relay Exchange", "drone-hijack", "Shared Control", "+18% relay range", "+12% recon uptime", "Island relay crews hand off survey drones as they cross between coverage areas."],
        ["Pampas Forecast Mesh", "oracle-grid", "Local Refinement", "+18% forecast accuracy", "+12% update speed", "Local observations sharpen projections when movement diverges from the regional forecast."],

        ["Continental Parallax Net", "quantum-eye", "Persistent Track", "+25% detection range", "+18% tracking duration", "Observers on both continents merge sightings into continuous aerospace tracks."],
        ["Pacific Umbra Wing", "stealth-cloak", "Low Visibility Flight", "+25% concealment duration", "-18% cloak recovery time", "Umbra crews match their signatures to the coastal air lanes they patrol."],
        ["Antilles Relay Flight", "condor-wing", "Airborne Exchange", "+25% relay range", "+18% recon uptime", "Mobile relays hold the line between island stations when weather closes coastal routes."],
        ["Laplace Forecast Chamber", "oracle-grid", "Scenario Forecast", "+25% forecast accuracy", "+18% update speed", "The chamber compares likely routes as new observations arrive from the network."],

        ["Panopticon Horizon Array", "quantum-eye", "Horizon Coverage", "+34% detection range", "+24% tracking duration", "Overlapping observation stations hold tracks from shoreline to upper air."],
        ["Vesper Cloak Wing", "stealth-cloak", "Rolling Concealment", "+34% concealment duration", "-24% cloak recovery time", "Each Vesper wing takes its turn covering the formation as it crosses open air."],
        ["Hemispheric Relay Accord", "ionosphere", "Relay Continuity", "+34% relay range", "+24% recon uptime", "Stations across the hemisphere retain shared control during routine relay handoffs."],
        ["Laplace Oracle Grid", "oracle-grid", "Live Forecast", "+40% forecast accuracy", "+30% tracking duration", "The Oracle Grid revises projections as concealed scouts, orbital optics, and island relays report in."],
      ],
    ],
    [
      "branch-geokinetic", "Geo-Kinetic & Magnetospheric Grid",
      "Andean mass-drivers & Amazonia bio-shielding", "#89b9d1", "uni-geo",
      [
        ["Altiplano Mass Track", "catapult-mass", "Highland Dispatch", "+10% freight throughput", "+8% launch cadence", "An Altiplano track sends freight between exposed plateau stations."],
        ["Amazonia Root Canopy", "amazonia-bio", "Living Shelter", "+12% shield capacity", "+8% canopy recovery", "Living roots join shield posts across seasonally flooded forest."],
        ["Orinoco Channel Foil", "hydrofoil-fin", "Shallow Passage", "+10% river transit speed", "+8% river cargo capacity", "Orinoco foils carry field crews across shallow stretches of the basin."],
        ["Atlantic Field Dial", "ionosphere", "Field Survey", "+10% grid stability", "+8% charge retention", "Coastal crews track the daily movement of the upper-air field."],

        ["Andean Ridge Driver", "catapult-mass", "Ridge Dispatch", "+18% freight throughput", "+12% launch cadence", "Ridge drivers lift cargo past gaps in the old mountain routes."],
        ["Amazonia Crown Lattice", "amazonia-bio", "Joined Canopy", "+18% shield capacity", "+12% canopy recovery", "Linked crowns close breaks in shelter when the forest floor floods."],
        ["Orinoco Basin Ferry", "hydrofoil-fin", "Basin Circuit", "+18% river transit speed", "+12% river cargo capacity", "Fast ferries circle through the basin with tools for remote field stations."],
        ["Atlantic Atlas Coil", "atlas-dynamo", "Charge Buffer", "+18% grid stability", "+12% charge retention", "A coastal coil holds reserve charge for stations riding out upper-air fluctuations."],

        ["Continental Mass Switchyard", "tectonic-rig", "Freight Handoff", "+25% freight throughput", "+18% launch cadence", "Anchored switchyards move cargo between highland and lowland tracks."],
        ["Amazonia Shield Basin", "plasma-dome", "Basin Shelter", "+25% shield capacity", "+18% canopy recovery", "Living anchor sites steady a dome that shelters several river settlements."],
        ["Two Oceans Foil Route", "hydrofoil-fin", "Linked River Routes", "+25% river transit speed", "+18% river cargo capacity", "Foil junctions connect inland settlements to two coastal freight corridors."],
        ["Hemispheric Field Ring", "ionosphere", "Distributed Charge", "+25% grid stability", "+18% charge retention", "Field stations share reserve charge as the upper-air field shifts along the coast."],

        ["Andean Atlas Rig", "tectonic-rig", "Deep Anchorage", "+34% freight throughput", "+24% launch cadence", "Deep supports keep the busiest plateau switchyard aligned through seismic shifts."],
        ["Amazonia Living Dome", "amazonia-bio", "Regrowing Shield", "+35% shield capacity", "+24% canopy recovery", "The canopy grows new anchor branches wherever old shield posts have failed."],
        ["Continental Watershed Fleet", "hydrofoil-fin", "Watershed Service", "+34% river transit speed", "+24% river cargo capacity", "A shared fleet carries tools and crews between the major watershed stations."],
        ["Solar Sentinel Dynamo", "atlas-dynamo", "Field Continuity", "+40% grid stability", "+30% shield capacity", "The dynamo shares solar charge across mountain freight yards, river fleets, and living shield stations."],
      ],
    ],
  ],
};

function buildFactionTree(faction) {
  const branches = [];
  const nodes = [];

  for (const [branchId, name, subtitle, accentHint, prefix, technologies] of FACTION_BRANCHES[faction]) {
    branches.push({ id: branchId, name, subtitle, accentHint });
    const branchNodes = [];

    for (const [index, [techName, iconId, trait, firstBonus, secondBonus, summary]] of technologies.entries()) {
      const tier = Math.floor(index / SLOTS_PER_TIER) + 1;
      const slot = index % SLOTS_PER_TIER;

      // Each slot builds on its previous tier. The capstone requires the entire previous tier.
      let prerequisites = [];
      if (tier > 1) {
        const tierStart = index - slot;
        prerequisites = index === technologies.length - 1
          ? branchNodes.slice(tierStart - SLOTS_PER_TIER, tierStart)
          : [branchNodes[index - SLOTS_PER_TIER]];
      }

      branchNodes.push({
        id: prefix + "-" + String(index + 1).padStart(2, "0"),
        faction,
        branchId,
        tier,
        slot,
        name: techName,
        cost: TIER_COSTS[tier - 1],
        iconId,
        trait,
        bonuses: [firstBonus, secondBonus],
        requires: prerequisites.map((node) => node.id),
        unlocks: [],
        summary,
      });

      for (const prerequisite of prerequisites) {
        prerequisite.unlocks.push(techName);
      }
    }

    for (const node of branchNodes) {
      if (node.unlocks.length === 0) {
        node.unlocks.push(`${node.trait} Apex Doctrine`, `${node.name} Division Tier`);
      }
    }

    nodes.push(...branchNodes);
  }

  return { branches, nodes };
}

export const TECH_TREES = {
  nation: buildFactionTree("nation"),
  organization: buildFactionTree("organization"),
  united: buildFactionTree("united"),
};

export function getTechTreeForFaction(factionId) {
  return TECH_TREES[factionId] || TECH_TREES.nation;
}
