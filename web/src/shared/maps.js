const FLOOR_Y = 480;
const STAGES = [
  // 1. SNOWBALL FIGHT — Curated Freeze Bomb arena with ice forts, breakable glass bridge & snowbank bounce pads
  {
    id: "snow_fort",
    name: "SNOWBALL FIGHT",
    theme: "ice",
    noDrops: true,
    defaultWeapon: "freeze",
    spawnPoints: [
      { x: 180, y: 400 },
      { x: 1420, y: 400 },
      { x: 340, y: 260 },
      { x: 1260, y: 260 }
    ],
    decors: [
      { type: "ice_crystal", x: 110, y: 470, w: 40, h: 52 },
      { type: "snow_pile", x: 340, y: 470, w: 78, h: 16 },
      { type: "snow_pile", x: 1260, y: 470, w: 78, h: 16 },
      { type: "ice_crystal", x: 1490, y: 470, w: 40, h: 52 }
    ],
    platforms: [
      { x: 60, y: 470, w: 460, h: 40 },
      { x: 1080, y: 470, w: 460, h: 40 },
      // Ice fort battlements
      { x: 240, y: 330, w: 200, h: 20, type: "thin" },
      { x: 1160, y: 330, w: 200, h: 20, type: "thin" },
      // Breakable frozen lake bridge in the middle
      { x: 560, y: 460, w: 220, h: 22, type: "glass", breakable: true, hp: 45 },
      { x: 820, y: 460, w: 220, h: 22, type: "glass", breakable: true, hp: 45 },
      // High glacier overlook
      { x: 670, y: 240, w: 260, h: 20, type: "thin" },
      // Snowbank bounce pads
      { x: 530, y: 350, w: 90, h: 18, type: "bounce" },
      { x: 980, y: 350, w: 90, h: 18, type: "bounce" }
    ],
    boxes: [],
    spikes: [
      { x: 470, y: 470, w: 60, h: 20, dir: 0 },
      { x: 1130, y: 470, w: 60, h: 20, dir: 0 }
    ]
  },
  // 2. SNIPER TOWERS — Curated AWP duel with twin skyscrapers, central rotating billboard & bounce flanks
  {
    id: "sniper_towers",
    name: "SNIPER TOWERS",
    theme: "urban",
    noDrops: true,
    defaultWeapon: "awp",
    spawnPoints: [
      { x: 160, y: 170 },
      { x: 1440, y: 170 },
      { x: 160, y: 390 },
      { x: 1440, y: 390 }
    ],
    decors: [
      { type: "antenna", x: 100, y: 230, w: 28, h: 72 },
      { type: "antenna", x: 1500, y: 230, w: 28, h: 72 }
    ],
    platforms: [
      // Left tower
      { x: 60, y: 460, w: 240, h: 36 },
      { x: 60, y: 340, w: 220, h: 18, type: "thin" },
      { x: 60, y: 230, w: 200, h: 20 },
      // Right tower
      { x: 1300, y: 460, w: 240, h: 36 },
      { x: 1320, y: 340, w: 220, h: 18, type: "thin" },
      { x: 1340, y: 230, w: 200, h: 20 },
      // Central rotating steel beam (gentle speed, easy to stand on)
      { x: 670, y: 310, w: 260, h: 22, type: "rotating", rotSpeed: 65e-4 },
      // Mid glass sniper perch
      { x: 710, y: 150, w: 180, h: 18, type: "glass", breakable: true, hp: 35 },
      // Lower bounce pads for aggressive flanks
      { x: 370, y: 470, w: 100, h: 18, type: "bounce" },
      { x: 1130, y: 470, w: 100, h: 18, type: "bounce" }
    ],
    boxes: [
      { x: 245, y: 180 },
      { x: 1355, y: 180 },
      { x: 265, y: 410 },
      { x: 1335, y: 410 }
    ]
  },
  // 3. GRENADE PIT — Curated Grenade chaos with destructible glass floors & crate barricades
  {
    id: "grenade_pit",
    name: "GRENADE PIT",
    theme: "volcano",
    noDrops: true,
    defaultWeapon: "grenade",
    spawnPoints: [
      { x: 200, y: 220 },
      { x: 1400, y: 220 },
      { x: 520, y: 380 },
      { x: 1080, y: 380 }
    ],
    decors: [
      { type: "charred_pillar", x: 120, y: 290, w: 30, h: 56 },
      { type: "charred_pillar", x: 1480, y: 290, w: 30, h: 56 }
    ],
    platforms: [
      // Outer bunker ledges
      { x: 80, y: 290, w: 260, h: 28 },
      { x: 1260, y: 290, w: 260, h: 28 },
      // Lower pit floor
      { x: 380, y: 460, w: 840, h: 36 },
      // Breakable glass mid-deck — blow it out from underneath!
      { x: 460, y: 330, w: 220, h: 20, type: "glass", breakable: true, hp: 50 },
      { x: 920, y: 330, w: 220, h: 20, type: "glass", breakable: true, hp: 50 },
      // Center bounce pad to escape grenades
      { x: 750, y: 440, w: 100, h: 18, type: "bounce" },
      // High escape perch
      { x: 690, y: 190, w: 220, h: 18, type: "thin" }
    ],
    boxes: [
      { x: 640, y: 410 },
      { x: 960, y: 410 },
      { x: 300, y: 240 },
      { x: 1300, y: 240 }
    ]
  },
  // 4. NINJA DOJO — Curated Sword arena with moving lantern platforms, thin pagoda tiers & trees
  {
    id: "sword_dojo",
    name: "NINJA DOJO",
    theme: "nature",
    noDrops: true,
    defaultWeapon: "sword",
    spawnPoints: [
      { x: 240, y: 400 },
      { x: 1360, y: 400 },
      { x: 800, y: 170 },
      { x: 800, y: 400 }
    ],
    platforms: [
      // Dojo main courtyard
      { x: 140, y: 470, w: 1320, h: 40 },
      // Pagoda eaves (thin drop-through)
      { x: 260, y: 350, w: 280, h: 18, type: "thin" },
      { x: 1060, y: 350, w: 280, h: 18, type: "thin" },
      { x: 620, y: 240, w: 360, h: 18, type: "thin" },
      // Moving side lantern lifts
      { x: 60, y: 320, w: 110, h: 18, type: "thin", dy: 1.2, minY: 180, maxY: 430 },
      { x: 1430, y: 320, w: 110, h: 18, type: "thin", dy: -1.2, minY: 180, maxY: 430 }
    ],
    boxes: [
      { x: 620, y: 420 },
      { x: 930, y: 420 }
    ],
    decors: [
      { type: "tree", x: 190, y: 470, w: 90, h: 90 },
      { type: "tree", x: 1410, y: 470, w: 90, h: 90 },
      { type: "bush", x: 520, y: 470, w: 70, h: 60 },
      { type: "bush", x: 1080, y: 470, w: 70, h: 60 },
      { type: "rock", x: 800, y: 470, w: 70, h: 60 }
    ]
  },
  // 5. LASER LAB — Curated Laser arena with rotating core, glass catwalks & vertical lifts
  {
    id: "laser_lab",
    name: "LASER LAB",
    theme: "neon",
    noDrops: true,
    defaultWeapon: "laser",
    spawnPoints: [
      { x: 180, y: 170 },
      { x: 1420, y: 170 },
      { x: 180, y: 400 },
      { x: 1420, y: 400 }
    ],
    decors: [
      { type: "street_lamp", x: 120, y: 470, w: 34, h: 92 },
      { type: "street_lamp", x: 1480, y: 470, w: 34, h: 92 }
    ],
    platforms: [
      { x: 80, y: 470, w: 260, h: 28 },
      { x: 1260, y: 470, w: 260, h: 28 },
      { x: 80, y: 240, w: 220, h: 20, type: "thin" },
      { x: 1300, y: 240, w: 220, h: 20, type: "thin" },
      // Vertical cyber lifts
      { x: 390, y: 320, w: 140, h: 18, type: "thin", dy: 1.4, minY: 190, maxY: 450 },
      { x: 1070, y: 320, w: 140, h: 18, type: "thin", dy: -1.4, minY: 190, maxY: 450 },
      // Central rotating reactor bridge
      { x: 670, y: 330, w: 260, h: 22, type: "rotating", rotSpeed: -7e-3 },
      // Upper glass bridge
      { x: 640, y: 170, w: 320, h: 18, type: "glass", breakable: true, hp: 50 }
    ]
  },
  // 6. SHOTGUN BUNKER — Curated close-quarters Shotgun arena with crate cover & flank bounce pads
  {
    id: "shotgun_bunker",
    name: "SHOTGUN BUNKER",
    theme: "military",
    noDrops: true,
    defaultWeapon: "shotgun",
    spawnPoints: [
      { x: 200, y: 400 },
      { x: 1400, y: 400 },
      { x: 660, y: 240 },
      { x: 940, y: 240 }
    ],
    decors: [
      { type: "antenna", x: 140, y: 470, w: 28, h: 74 },
      { type: "antenna", x: 1460, y: 470, w: 28, h: 74 }
    ],
    platforms: [
      { x: 100, y: 470, w: 1400, h: 36 },
      { x: 100, y: 90, w: 1400, h: 30 },
      // Center mezzanine
      { x: 540, y: 310, w: 520, h: 20, type: "thin" },
      // Side cover pillars
      { x: 380, y: 340, w: 36, h: 130 },
      { x: 1184, y: 340, w: 36, h: 130 },
      // Flank bounce pads
      { x: 240, y: 452, w: 80, h: 18, type: "bounce" },
      { x: 1280, y: 452, w: 80, h: 18, type: "bounce" }
    ],
    boxes: [
      { x: 680, y: 420 },
      { x: 870, y: 420 },
      { x: 775, y: 260 }
    ]
  },
  // 7. CLOCKWORK MILL — Twin giant rotating propellers + crates & elevated balconies
  {
    id: "clockwork_mill",
    name: "CLOCKWORK MILL",
    theme: "military",
    spawnPoints: [
      { x: 160, y: 380 },
      { x: 1440, y: 380 },
      { x: 800, y: 140 },
      { x: 800, y: 400 }
    ],
    decors: [
      { type: "antenna", x: 100, y: 450, w: 28, h: 74 },
      { type: "antenna", x: 1500, y: 450, w: 28, h: 74 }
    ],
    platforms: [
      { x: 60, y: 450, w: 240, h: 32 },
      { x: 1300, y: 450, w: 240, h: 32 },
      // Twin counter-rotating gear bridges
      { x: 370, y: 340, w: 240, h: 22, type: "rotating", rotSpeed: 7e-3 },
      { x: 990, y: 340, w: 240, h: 22, type: "rotating", rotSpeed: -7e-3 },
      // Center floor & top perch
      { x: 680, y: 470, w: 240, h: 30 },
      { x: 680, y: 210, w: 240, h: 20, type: "thin" },
      // Side sniper balconies
      { x: 80, y: 220, w: 180, h: 18, type: "thin" },
      { x: 1340, y: 220, w: 180, h: 18, type: "thin" }
    ],
    boxes: [
      { x: 260, y: 400 },
      { x: 1340, y: 400 }
    ]
  },
  // 8. GLASS TOWER — 4-story breakable skyscraper: shoot the floor out from under enemies!
  {
    id: "glass_tower",
    name: "GLASS TOWER",
    theme: "urban",
    spawnPoints: [
      { x: 420, y: 120 },
      { x: 1180, y: 120 },
      { x: 420, y: 295 },
      { x: 1180, y: 295 }
    ],
    decors: [
      { type: "street_lamp", x: 280, y: 480, w: 34, h: 92 },
      { type: "street_lamp", x: 1320, y: 480, w: 34, h: 92 }
    ],
    platforms: [
      // Solid steel side anchors
      { x: 240, y: 480, w: 240, h: 32 },
      { x: 1120, y: 480, w: 240, h: 32 },
      // Floor 1 (bottom glass)
      { x: 500, y: 480, w: 280, h: 20, type: "glass", breakable: true, hp: 55 },
      { x: 820, y: 480, w: 280, h: 20, type: "glass", breakable: true, hp: 55 },
      // Floor 2 (mid glass + solid wings)
      { x: 300, y: 360, w: 220, h: 20 },
      { x: 540, y: 360, w: 520, h: 20, type: "glass", breakable: true, hp: 50 },
      { x: 1080, y: 360, w: 220, h: 20 },
      // Floor 3 (upper glass)
      { x: 420, y: 240, w: 360, h: 20, type: "glass", breakable: true, hp: 45 },
      { x: 820, y: 240, w: 360, h: 20, type: "glass", breakable: true, hp: 45 },
      // Roof perches
      { x: 340, y: 180, w: 160, h: 18, type: "thin" },
      { x: 1100, y: 180, w: 160, h: 18, type: "thin" },
      // Emergency side bounce pads
      { x: 110, y: 450, w: 90, h: 18, type: "bounce" },
      { x: 1400, y: 450, w: 90, h: 18, type: "bounce" }
    ],
    boxes: [
      { x: 775, y: 310 },
      { x: 775, y: 190 }
    ]
  },
  // 9. SKY BOUNCE — High-flying bounce pads + disappearing clouds + floating shrine
  {
    id: "sky_bounce",
    name: "SKY BOUNCE",
    theme: "sky",
    spawnPoints: [
      { x: 180, y: 360 },
      { x: 1420, y: 360 },
      { x: 800, y: 150 },
      { x: 800, y: 380 }
    ],
    decors: [
      { type: "grass_tuft", x: 130, y: 430, w: 32, h: 18 },
      { type: "grass_tuft", x: 800, y: 450, w: 32, h: 18 },
      { type: "grass_tuft", x: 1470, y: 430, w: 32, h: 18 }
    ],
    platforms: [
      { x: 80, y: 430, w: 220, h: 28 },
      { x: 1300, y: 430, w: 220, h: 28 },
      // Disappearing clouds (3 seconds before vanishing, 3.5s respawn)
      { x: 370, y: 340, w: 140, h: 20, type: "cloud", fadeable: true, fadeAfter: 120, respawnAfter: 210 },
      { x: 1090, y: 340, w: 140, h: 20, type: "cloud", fadeable: true, fadeAfter: 120, respawnAfter: 210 },
      { x: 460, y: 200, w: 140, h: 20, type: "cloud", fadeable: true, fadeAfter: 120, respawnAfter: 210 },
      { x: 1e3, y: 200, w: 140, h: 20, type: "cloud", fadeable: true, fadeAfter: 120, respawnAfter: 210 },
      // Center shrine & bottom island
      { x: 660, y: 450, w: 280, h: 28 },
      { x: 680, y: 220, w: 240, h: 20, type: "thin" },
      // Bounce launchpads
      { x: 380, y: 470, w: 110, h: 18, type: "bounce" },
      { x: 1110, y: 470, w: 110, h: 18, type: "bounce" },
      { x: 750, y: 432, w: 100, h: 18, type: "bounce" }
    ]
  },
  // 10. FOREST CLEARING — Classic balanced 3-tier woodland arena with trees, bushes, rocks & crates
  {
    id: "forest_clearing",
    name: "FOREST CLEARING",
    theme: "nature",
    spawnPoints: [
      { x: 240, y: 400 },
      { x: 1360, y: 400 },
      { x: 520, y: 270 },
      { x: 1080, y: 270 }
    ],
    platforms: [
      { x: 120, y: 470, w: 1360, h: 40 },
      { x: 360, y: 340, w: 280, h: 20, type: "thin" },
      { x: 960, y: 340, w: 280, h: 20, type: "thin" },
      { x: 640, y: 210, w: 320, h: 20, type: "thin" }
    ],
    boxes: [
      { x: 800, y: 420 },
      { x: 400, y: 290 },
      { x: 1200, y: 290 }
    ],
    decors: [
      { type: "tree", x: 190, y: 470, w: 95, h: 95 },
      { type: "tree", x: 1410, y: 470, w: 95, h: 95 },
      { type: "bush", x: 340, y: 470, w: 75, h: 65 },
      { type: "bush", x: 1260, y: 470, w: 75, h: 65 },
      { type: "rock", x: 650, y: 470, w: 70, h: 60 },
      { type: "rock", x: 950, y: 470, w: 70, h: 60 }
    ],
    spikes: [
      { x: 470, y: 470, w: 80, h: 20, dir: 0 },
      { x: 1130, y: 470, w: 80, h: 20, dir: 0 }
    ]
  },
  // 11. MAGMA RISE — Rising lava vertical climb with bounce pads & rotating summit
  {
    id: "magma_rise",
    name: "MAGMA RISE",
    theme: "volcano",
    hazard: "lava",
    spawnPoints: [
      { x: 240, y: 390 },
      { x: 1360, y: 390 },
      { x: 560, y: 260 },
      { x: 1040, y: 260 }
    ],
    decors: [
      { type: "charred_pillar", x: 160, y: 460, w: 30, h: 56 },
      { type: "charred_pillar", x: 1440, y: 460, w: 30, h: 56 }
    ],
    platforms: [
      { x: 120, y: 460, w: 260, h: 24 },
      { x: 1220, y: 460, w: 260, h: 24 },
      { x: 440, y: 340, w: 240, h: 20, type: "thin" },
      { x: 920, y: 340, w: 240, h: 20, type: "thin" },
      { x: 220, y: 220, w: 220, h: 20, type: "thin" },
      { x: 1160, y: 220, w: 220, h: 20, type: "thin" },
      // Rotating summit bridge
      { x: 670, y: 170, w: 260, h: 20, type: "rotating", rotSpeed: 65e-4 },
      // Emergency bounce pads above lava
      { x: 750, y: 460, w: 100, h: 18, type: "bounce" }
    ]
  },
  // 12. SAW CORRIDOR — Closing saw walls pushing everyone into crates, glass & center bounce
  {
    id: "saw_corridor",
    name: "SAW CORRIDOR",
    theme: "dungeon",
    hazard: "saws",
    spawnPoints: [
      { x: 380, y: 400 },
      { x: 1220, y: 400 },
      { x: 620, y: 250 },
      { x: 980, y: 250 }
    ],
    decors: [
      { type: "broken_pillar", x: 310, y: 470, w: 36, h: 64 },
      { type: "lantern_post", x: 800, y: 470, w: 38, h: 82 },
      { type: "broken_pillar", x: 1290, y: 470, w: 36, h: 64 }
    ],
    platforms: [
      { x: 260, y: 470, w: 1080, h: 36 },
      { x: 500, y: 320, w: 240, h: 20, type: "glass", breakable: true, hp: 50 },
      { x: 860, y: 320, w: 240, h: 20, type: "glass", breakable: true, hp: 50 },
      { x: 680, y: 200, w: 240, h: 18, type: "thin" },
      { x: 750, y: 452, w: 100, h: 18, type: "bounce" }
    ],
    boxes: [
      { x: 540, y: 420 },
      { x: 1010, y: 420 }
    ]
  },
  // 13. ZERO-G STATION — Low-gravity orbital station with moving airlocks & rotating solar wing
  {
    id: "zero_g_station",
    name: "ZERO-G STATION",
    theme: "space",
    gravity: 0.35,
    spawnPoints: [
      { x: 200, y: 360 },
      { x: 1400, y: 360 },
      { x: 800, y: 65 },
      { x: 800, y: 390 }
    ],
    platforms: [
      { x: 100, y: 430, w: 220, h: 24 },
      { x: 1280, y: 430, w: 220, h: 24 },
      { x: 660, y: 460, w: 280, h: 24 },
      // Moving orbital elevators
      { x: 400, y: 280, w: 160, h: 18, type: "thin", dy: 1, minY: 140, maxY: 420 },
      { x: 1040, y: 280, w: 160, h: 18, type: "thin", dy: -1, minY: 140, maxY: 420 },
      // Rotating solar array (ample clearance below top deck)
      { x: 680, y: 290, w: 240, h: 20, type: "rotating", rotSpeed: 65e-4 },
      { x: 680, y: 120, w: 240, h: 18, type: "thin" }
    ]
  },
  // 14. TOXIC SEWERS — Lower toxic gas pools with breakable glass grates above & moving catwalks
  {
    id: "toxic_sewers",
    name: "TOXIC SEWERS",
    theme: "dungeon",
    spawnPoints: [
      { x: 180, y: 260 },
      { x: 1420, y: 260 },
      { x: 800, y: 220 },
      { x: 800, y: 400 }
    ],
    decors: [
      { type: "lantern_post", x: 110, y: 330, w: 38, h: 82 },
      { type: "lantern_post", x: 1490, y: 330, w: 38, h: 82 }
    ],
    platforms: [
      // Safe outer catwalks
      { x: 60, y: 330, w: 260, h: 26 },
      { x: 1280, y: 330, w: 260, h: 26 },
      // Lower sewer floor (toxic pools sit on left & right)
      { x: 260, y: 470, w: 1080, h: 36 },
      // Glass grates directly over the toxic vats!
      { x: 360, y: 330, w: 260, h: 20, type: "glass", breakable: true, hp: 45 },
      { x: 980, y: 330, w: 260, h: 20, type: "glass", breakable: true, hp: 45 },
      // Center safe bridge + moving upper crane
      { x: 660, y: 290, w: 280, h: 20, type: "thin" },
      { x: 680, y: 170, w: 240, h: 18, type: "thin", dx: 1.8, minX: 380, maxX: 980 }
    ],
    traps: [
      { x: 490, y: 430, w: 220, h: 80, damage: 2 },
      { x: 1110, y: 430, w: 220, h: 80, damage: 2 }
    ],
    boxes: [
      { x: 700, y: 420 },
      { x: 900, y: 420 }
    ]
  },
  // 15. SPIKE GAUNTLET — Tactical spikes, wall-jump columns & high-reward bounce center
  {
    id: "spike_gauntlet",
    name: "SPIKE GAUNTLET",
    theme: "volcano",
    spawnPoints: [
      { x: 180, y: 400 },
      { x: 1420, y: 400 },
      { x: 800, y: 150 },
      { x: 560, y: 280 }
    ],
    decors: [
      { type: "charred_pillar", x: 130, y: 470, w: 32, h: 62 },
      { type: "charred_pillar", x: 1470, y: 470, w: 32, h: 62 }
    ],
    platforms: [
      { x: 80, y: 470, w: 1440, h: 36 },
      // Wall-jump pillars
      { x: 460, y: 270, w: 34, h: 140 },
      { x: 1106, y: 270, w: 34, h: 140 },
      // Mid & upper decks
      { x: 520, y: 350, w: 220, h: 20, type: "thin" },
      { x: 860, y: 350, w: 220, h: 20, type: "thin" },
      { x: 660, y: 220, w: 280, h: 20, type: "thin" },
      // Center bounce over floor spikes
      { x: 750, y: 452, w: 100, h: 18, type: "bounce" }
    ],
    spikes: [
      { x: 630, y: 470, w: 80, h: 22, dir: 0 },
      { x: 970, y: 470, w: 80, h: 22, dir: 0 },
      { x: 350, y: 470, w: 60, h: 22, dir: 0 },
      { x: 1250, y: 470, w: 60, h: 22, dir: 0 }
    ]
  },
  // 16. BLACKOUT LAB — 60 FPS flashlight stealth arena with 3 clean lanes & crate cover
  {
    id: "blackout_lab",
    name: "BLACKOUT LAB",
    theme: "dark",
    hazard: "lights_out",
    spawnPoints: [
      { x: 180, y: 400 },
      { x: 1420, y: 400 },
      { x: 800, y: 160 },
      { x: 550, y: 280 }
    ],
    decors: [
      { type: "lantern_post", x: 140, y: 470, w: 38, h: 82 },
      { type: "lantern_post", x: 800, y: 470, w: 38, h: 82 },
      { type: "lantern_post", x: 1460, y: 470, w: 38, h: 82 }
    ],
    platforms: [
      { x: 80, y: 470, w: 1440, h: 36 },
      { x: 420, y: 350, w: 260, h: 20, type: "thin" },
      { x: 920, y: 350, w: 260, h: 20, type: "thin" },
      { x: 640, y: 230, w: 320, h: 20, type: "thin" },
      { x: 120, y: 290, w: 180, h: 18, type: "thin" },
      { x: 1300, y: 290, w: 180, h: 18, type: "thin" }
    ],
    boxes: [
      { x: 360, y: 420 },
      { x: 775, y: 420 },
      { x: 1190, y: 420 }
    ]
  },
  // 17. DESERT CANYON — Twin mesas, breakable glass suspension bridge & canyon bounce geyser
  {
    id: "desert_canyon",
    name: "DESERT CANYON",
    theme: "desert",
    spawnPoints: [
      { x: 180, y: 280 },
      { x: 1420, y: 280 },
      { x: 520, y: 400 },
      { x: 1080, y: 400 }
    ],
    platforms: [
      // Twin outer mesas
      { x: 60, y: 350, w: 300, h: 36 },
      { x: 1240, y: 350, w: 300, h: 36 },
      // Lower canyon terraces
      { x: 380, y: 470, w: 280, h: 32 },
      { x: 940, y: 470, w: 280, h: 32 },
      // Breakable suspension bridge between mesas
      { x: 420, y: 330, w: 360, h: 18, type: "glass", breakable: true, hp: 50 },
      { x: 820, y: 330, w: 360, h: 18, type: "glass", breakable: true, hp: 50 },
      // Canyon geyser bounce pad
      { x: 740, y: 470, w: 120, h: 18, type: "bounce" },
      // Sun rock perch
      { x: 680, y: 200, w: 240, h: 18, type: "thin" }
    ],
    boxes: [
      { x: 310, y: 300 },
      { x: 1290, y: 300 }
    ],
    decors: [
      { type: "rock", x: 140, y: 350, w: 80, h: 70 },
      { type: "rock", x: 1460, y: 350, w: 80, h: 70 }
    ]
  },
  // 18. FINAL ARENA — Clean competitive duel stage with 2 side platforms & central crate
  {
    id: "final_arena",
    name: "FINAL ARENA",
    theme: "nature",
    spawnPoints: [
      { x: 460, y: 360 },
      { x: 1140, y: 360 },
      { x: 680, y: 360 },
      { x: 920, y: 360 }
    ],
    platforms: [
      { x: 320, y: 440, w: 960, h: 42 },
      { x: 420, y: 310, w: 220, h: 18, type: "thin" },
      { x: 960, y: 310, w: 220, h: 18, type: "thin" },
      { x: 690, y: 200, w: 220, h: 18, type: "thin" }
    ],
    boxes: [
      { x: 775, y: 390 }
    ],
    decors: [
      { type: "bush", x: 370, y: 440, w: 65, h: 55 },
      { type: "bush", x: 1230, y: 440, w: 65, h: 55 }
    ]
  },
  // 19. CRYSTAL PALACE — 100% Breakable Glass/Ice Panels! Shoot exact holes under enemies!
  {
    id: "crystal_palace",
    name: "CRYSTAL PALACE",
    theme: "ice",
    spawnPoints: [
      { x: 240, y: 380 },
      { x: 1360, y: 380 },
      { x: 460, y: 210 },
      { x: 1140, y: 210 }
    ],
    platforms: [
      { x: 140, y: 460, w: 1320, h: 22, type: "glass", breakable: true, hp: 45 },
      { x: 260, y: 340, w: 420, h: 20, type: "glass", breakable: true, hp: 40 },
      { x: 920, y: 340, w: 420, h: 20, type: "glass", breakable: true, hp: 40 },
      { x: 380, y: 260, w: 840, h: 20, type: "glass", breakable: true, hp: 40 },
      { x: 560, y: 150, w: 480, h: 20, type: "glass", breakable: true, hp: 35 }
    ],
    boxes: [
      { x: 800, y: 410 },
      { x: 800, y: 210 }
    ]
  },
  // 20. CLOUD NINE — 100% Disappearing Cloud Platforms! Keep moving or fall!
  {
    id: "cloud_nine",
    name: "CLOUD NINE",
    theme: "sky",
    spawnPoints: [
      { x: 220, y: 360 },
      { x: 1380, y: 360 },
      { x: 560, y: 210 },
      { x: 1040, y: 210 }
    ],
    platforms: [
      { x: 120, y: 430, w: 220, h: 22, type: "cloud", fadeable: true, fadeAfter: 120, respawnAfter: 200 },
      { x: 420, y: 460, w: 220, h: 22, type: "cloud", fadeable: true, fadeAfter: 120, respawnAfter: 200 },
      { x: 700, y: 420, w: 200, h: 22, type: "cloud", fadeable: true, fadeAfter: 120, respawnAfter: 200 },
      { x: 960, y: 460, w: 220, h: 22, type: "cloud", fadeable: true, fadeAfter: 120, respawnAfter: 200 },
      { x: 1260, y: 430, w: 220, h: 22, type: "cloud", fadeable: true, fadeAfter: 120, respawnAfter: 200 },
      { x: 240, y: 300, w: 200, h: 22, type: "cloud", fadeable: true, fadeAfter: 120, respawnAfter: 200 },
      { x: 480, y: 280, w: 200, h: 22, type: "cloud", fadeable: true, fadeAfter: 120, respawnAfter: 200 },
      { x: 920, y: 280, w: 200, h: 22, type: "cloud", fadeable: true, fadeAfter: 120, respawnAfter: 200 },
      { x: 1160, y: 300, w: 200, h: 22, type: "cloud", fadeable: true, fadeAfter: 120, respawnAfter: 200 },
      { x: 660, y: 170, w: 280, h: 22, type: "cloud", fadeable: true, fadeAfter: 120, respawnAfter: 200 }
    ]
  },
  // 21. IRON MAIDEN — 4-Direction Spike Labyrinth & Wall-Jump Shafts!
  {
    id: "iron_maiden",
    name: "IRON MAIDEN",
    theme: "dungeon",
    noDrops: true,
    spawnPoints: [
      { x: 200, y: 390 },
      { x: 1400, y: 390 },
      { x: 640, y: 170 },
      { x: 960, y: 170 }
    ],
    decors: [
      { type: "broken_pillar", x: 130, y: 470, w: 38, h: 68 },
      { type: "broken_pillar", x: 1470, y: 470, w: 38, h: 68 }
    ],
    platforms: [
      { x: 80, y: 470, w: 1440, h: 36 },
      { x: 80, y: 80, w: 1440, h: 28 },
      { x: 380, y: 240, w: 32, h: 160 },
      { x: 1188, y: 240, w: 32, h: 160 },
      { x: 540, y: 240, w: 520, h: 22, type: "thin" },
      { x: 520, y: 360, w: 200, h: 20, type: "thin" },
      { x: 880, y: 360, w: 200, h: 20, type: "thin" },
      { x: 750, y: 452, w: 100, h: 18, type: "bounce" }
    ],
    spikes: [
      { x: 520, y: 470, w: 90, h: 22, dir: 0 },
      { x: 1080, y: 470, w: 90, h: 22, dir: 0 },
      { x: 800, y: 108, w: 120, h: 22, dir: 180 },
      { x: 412, y: 320, w: 70, h: 20, dir: 90 },
      { x: 1188, y: 320, w: 70, h: 20, dir: 270 }
    ]
  },
  // 22. ACID REACTOR — Wide Toxic Gas Vats + Breakable Glass Catwalks Above!
  {
    id: "acid_reactor",
    name: "ACID REACTOR",
    theme: "military",
    spawnPoints: [
      { x: 160, y: 240 },
      { x: 1440, y: 240 },
      { x: 560, y: 160 },
      { x: 1040, y: 160 }
    ],
    decors: [
      { type: "antenna", x: 100, y: 310, w: 28, h: 72 },
      { type: "antenna", x: 1500, y: 310, w: 28, h: 72 }
    ],
    platforms: [
      { x: 60, y: 310, w: 220, h: 30 },
      { x: 1320, y: 310, w: 220, h: 30 },
      { x: 200, y: 480, w: 1200, h: 32 },
      { x: 300, y: 330, w: 360, h: 20, type: "glass", breakable: true, hp: 40 },
      { x: 940, y: 330, w: 360, h: 20, type: "glass", breakable: true, hp: 40 },
      { x: 480, y: 220, w: 640, h: 20, type: "thin" },
      { x: 750, y: 462, w: 100, h: 18, type: "bounce" }
    ],
    traps: [
      { x: 480, y: 435, w: 340, h: 85, damage: 2 },
      { x: 1120, y: 435, w: 340, h: 85, damage: 2 }
    ],
    boxes: [
      { x: 800, y: 170 }
    ]
  },
  // 23. BOW CANYON — Curated Bow Arena with High Cliffs, Rock Cover & Archways
  {
    id: "bow_canyon",
    name: "BOW CANYON",
    theme: "desert",
    noDrops: true,
    defaultWeapon: "bow",
    spawnPoints: [
      { x: 180, y: 260 },
      { x: 1420, y: 260 },
      { x: 540, y: 390 },
      { x: 1060, y: 390 }
    ],
    platforms: [
      { x: 60, y: 330, w: 280, h: 36 },
      { x: 1260, y: 330, w: 280, h: 36 },
      { x: 380, y: 460, w: 840, h: 36 },
      { x: 500, y: 300, w: 220, h: 18, type: "thin" },
      { x: 880, y: 300, w: 220, h: 18, type: "thin" },
      { x: 680, y: 180, w: 240, h: 18, type: "thin" }
    ],
    boxes: [
      { x: 800, y: 410 }
    ],
    decors: [
      { type: "rock", x: 260, y: 330, w: 75, h: 65 },
      { type: "rock", x: 1340, y: 330, w: 75, h: 65 }
    ]
  },
  // 24. JAVELIN COLOSSEUM — Curated Javelin Arena with Tiered Steps & Center Bounce
  {
    id: "javelin_colosseum",
    name: "JAVELIN COLOSSEUM",
    theme: "desert",
    noDrops: true,
    defaultWeapon: "javelin",
    spawnPoints: [
      { x: 200, y: 390 },
      { x: 1400, y: 390 },
      { x: 460, y: 270 },
      { x: 1140, y: 270 }
    ],
    platforms: [
      { x: 100, y: 470, w: 1400, h: 38 },
      { x: 320, y: 350, w: 280, h: 22, type: "thin" },
      { x: 1e3, y: 350, w: 280, h: 22, type: "thin" },
      { x: 620, y: 230, w: 360, h: 20, type: "thin" },
      { x: 750, y: 452, w: 100, h: 18, type: "bounce" }
    ],
    boxes: [
      { x: 540, y: 420 },
      { x: 1060, y: 420 }
    ],
    decors: [
      { type: "rock", x: 340, y: 470, w: 70, h: 60 },
      { type: "rock", x: 1260, y: 470, w: 70, h: 60 }
    ]
  },
  // 25. SHURIKEN ROOFTOPS — Curated Ninja Star Arena with Vertical Moving Lifts
  {
    id: "shuriken_rooftops",
    name: "SHURIKEN ROOFTOPS",
    theme: "urban",
    noDrops: true,
    defaultWeapon: "ninjaStar",
    spawnPoints: [
      { x: 180, y: 390 },
      { x: 1420, y: 390 },
      { x: 800, y: 150 },
      { x: 800, y: 390 }
    ],
    decors: [
      { type: "antenna", x: 100, y: 460, w: 28, h: 76 },
      { type: "street_lamp", x: 300, y: 460, w: 34, h: 94 },
      { type: "street_lamp", x: 1300, y: 460, w: 34, h: 94 },
      { type: "antenna", x: 1500, y: 460, w: 28, h: 76 }
    ],
    platforms: [
      { x: 60, y: 460, w: 300, h: 36 },
      { x: 1240, y: 460, w: 300, h: 36 },
      { x: 620, y: 460, w: 360, h: 32 },
      { x: 400, y: 310, w: 150, h: 18, type: "thin", dy: 1.3, minY: 180, maxY: 440 },
      { x: 1050, y: 310, w: 150, h: 18, type: "thin", dy: -1.3, minY: 180, maxY: 440 },
      { x: 640, y: 220, w: 320, h: 20, type: "thin" }
    ],
    boxes: [
      { x: 280, y: 410 },
      { x: 1320, y: 410 }
    ]
  },
  // 26. ROCKET SILO — Curated Rocket Launcher Arena with Glass Catwalks & Bounce Pads
  {
    id: "rocket_silo",
    name: "ROCKET SILO",
    theme: "volcano",
    noDrops: true,
    defaultWeapon: "rocket",
    spawnPoints: [
      { x: 180, y: 170 },
      { x: 1420, y: 170 },
      { x: 180, y: 390 },
      { x: 1420, y: 390 }
    ],
    decors: [
      { type: "charred_pillar", x: 110, y: 240, w: 30, h: 56 },
      { type: "charred_pillar", x: 1490, y: 240, w: 30, h: 56 }
    ],
    platforms: [
      { x: 60, y: 470, w: 280, h: 34 },
      { x: 1260, y: 470, w: 280, h: 34 },
      { x: 60, y: 240, w: 240, h: 22 },
      { x: 1300, y: 240, w: 240, h: 22 },
      { x: 420, y: 370, w: 760, h: 20, type: "glass", breakable: true, hp: 45 },
      { x: 560, y: 210, w: 480, h: 20, type: "thin" },
      { x: 400, y: 470, w: 100, h: 18, type: "bounce" },
      { x: 1100, y: 470, w: 100, h: 18, type: "bounce" }
    ],
    boxes: [
      { x: 800, y: 160 }
    ]
  },
  // 27. HIGH NOON — Curated Pistol Standoff with Saloon Balconies & Crates
  {
    id: "high_noon",
    name: "HIGH NOON",
    theme: "desert",
    noDrops: true,
    defaultWeapon: "pistol",
    spawnPoints: [
      { x: 200, y: 400 },
      { x: 1400, y: 400 },
      { x: 260, y: 250 },
      { x: 1340, y: 250 }
    ],
    platforms: [
      { x: 80, y: 470, w: 1440, h: 38 },
      { x: 120, y: 320, w: 300, h: 20, type: "thin" },
      { x: 1180, y: 320, w: 300, h: 20, type: "thin" },
      { x: 620, y: 240, w: 360, h: 20, type: "thin" }
    ],
    boxes: [
      { x: 600, y: 420 },
      { x: 1e3, y: 420 },
      { x: 800, y: 420 }
    ],
    decors: [
      { type: "rock", x: 420, y: 470, w: 70, h: 60 },
      { type: "rock", x: 1180, y: 470, w: 70, h: 60 }
    ]
  },
  // 28. FACTORY BELT — Dual Horizontal Conveyor Platforms + Upper Catwalk
  {
    id: "factory_belt",
    name: "FACTORY BELT",
    theme: "military",
    spawnPoints: [
      { x: 150, y: 360 },
      { x: 1450, y: 360 },
      { x: 600, y: 190 },
      { x: 1e3, y: 190 }
    ],
    platforms: [
      { x: 50, y: 430, w: 200, h: 30 },
      { x: 1350, y: 430, w: 200, h: 30 },
      { x: 280, y: 430, w: 240, h: 20, dx: 2, minX: 260, maxX: 520 },
      { x: 1080, y: 430, w: 240, h: 20, dx: -2, minX: 840, maxX: 1100 },
      { x: 480, y: 260, w: 640, h: 20, type: "thin" },
      { x: 750, y: 470, w: 100, h: 18, type: "bounce" }
    ],
    boxes: [
      { x: 800, y: 210 }
    ]
  },
  // 29. BOX TOWER — Collapsing Physics Crate Pyramid! Break the base & watch it crumble!
  {
    id: "box_tower",
    name: "BOX TOWER",
    theme: "urban",
    spawnPoints: [
      { x: 200, y: 390 },
      { x: 1400, y: 390 },
      { x: 520, y: 390 },
      { x: 1080, y: 390 }
    ],
    decors: [
      { type: "street_lamp", x: 140, y: 470, w: 34, h: 92 },
      { type: "street_lamp", x: 1460, y: 470, w: 34, h: 92 }
    ],
    platforms: [
      { x: 100, y: 470, w: 220, h: 28 },
      { x: 1280, y: 470, w: 220, h: 28 },
      { x: 460, y: 470, w: 680, h: 26 }
    ],
    boxes: [
      { x: 640, y: 420 },
      { x: 700, y: 420 },
      { x: 760, y: 420 },
      { x: 820, y: 420 },
      { x: 880, y: 420 },
      { x: 940, y: 420 },
      { x: 670, y: 365 },
      { x: 730, y: 365 },
      { x: 790, y: 365 },
      { x: 850, y: 365 },
      { x: 910, y: 365 },
      { x: 700, y: 310 },
      { x: 760, y: 310 },
      { x: 820, y: 310 },
      { x: 880, y: 310 },
      { x: 760, y: 255 },
      { x: 820, y: 255 }
    ]
  },
  // 30. CRATE RAIN — Crates Fall From the Sky Instead of Weapons!
  {
    id: "crate_rain",
    name: "CRATE RAIN",
    theme: "military",
    mutator: "crate_rain",
    spawnPoints: [
      { x: 220, y: 390 },
      { x: 1380, y: 390 },
      { x: 600, y: 390 },
      { x: 1e3, y: 390 }
    ],
    platforms: [
      { x: 120, y: 470, w: 1360, h: 38 },
      { x: 340, y: 310, w: 220, h: 18, type: "thin" },
      { x: 1040, y: 310, w: 220, h: 18, type: "thin" }
    ]
  },
  // 31. GHOST FOREST — Everyone is Permanently Invisible Until They Attack or Dash!
  {
    id: "ghost_forest",
    name: "GHOST FOREST",
    theme: "nature",
    mutator: "ghost_forest",
    spawnPoints: [
      { x: 200, y: 400 },
      { x: 1400, y: 400 },
      { x: 520, y: 250 },
      { x: 1080, y: 250 }
    ],
    platforms: [
      { x: 100, y: 470, w: 1400, h: 40 },
      { x: 360, y: 330, w: 300, h: 20, type: "thin" },
      { x: 940, y: 330, w: 300, h: 20, type: "thin" },
      { x: 640, y: 200, w: 320, h: 20, type: "thin" }
    ],
    decors: [
      { type: "tree", x: 180, y: 470, w: 100, h: 100 },
      { type: "tree", x: 540, y: 470, w: 95, h: 95 },
      { type: "tree", x: 1060, y: 470, w: 95, h: 95 },
      { type: "tree", x: 1420, y: 470, w: 100, h: 100 },
      { type: "bush", x: 340, y: 470, w: 80, h: 70 },
      { type: "bush", x: 800, y: 470, w: 85, h: 70 },
      { type: "bush", x: 1260, y: 470, w: 80, h: 70 },
      { type: "rock", x: 680, y: 470, w: 70, h: 60 },
      { type: "rock", x: 920, y: 470, w: 70, h: 60 }
    ],
    spikes: [
      { x: 430, y: 470, w: 80, h: 20, dir: 0 },
      { x: 1170, y: 470, w: 80, h: 20, dir: 0 }
    ]
  },
  // 32. DON'T JUMP! — Low Spiked Ceiling! Jumping Kills You — Crouch, Dash & Cover!
  {
    id: "dont_jump",
    name: "DON'T JUMP!",
    theme: "dungeon",
    spawnPoints: [
      { x: 200, y: 390 },
      { x: 1400, y: 390 },
      { x: 580, y: 390 },
      { x: 1020, y: 390 }
    ],
    platforms: [
      { x: 80, y: 470, w: 1440, h: 40 },
      { x: 80, y: 300, w: 1440, h: 28 }
    ],
    spikes: [
      { x: 220, y: 328, w: 240, h: 20, dir: 180 },
      { x: 500, y: 328, w: 280, h: 20, dir: 180 },
      { x: 800, y: 328, w: 280, h: 20, dir: 180 },
      { x: 1100, y: 328, w: 280, h: 20, dir: 180 },
      { x: 1380, y: 328, w: 240, h: 20, dir: 180 }
    ],
    boxes: [
      { x: 380, y: 420 },
      { x: 800, y: 420 },
      { x: 1220, y: 420 }
    ]
  },
  // 33. TNT WAREHOUSE — All Crates Are Explosive TNT! Chain-Reaction Chaos!
  {
    id: "tnt_warehouse",
    name: "TNT WAREHOUSE",
    theme: "volcano",
    tntBoxes: true,
    spawnPoints: [
      { x: 160, y: 390 },
      { x: 1440, y: 390 },
      { x: 160, y: 200 },
      { x: 1440, y: 200 }
    ],
    decors: [
      { type: "charred_pillar", x: 110, y: 470, w: 32, h: 62 },
      { type: "charred_pillar", x: 1490, y: 470, w: 32, h: 62 }
    ],
    platforms: [
      { x: 60, y: 470, w: 1480, h: 38 },
      { x: 60, y: 280, w: 240, h: 20, type: "thin" },
      { x: 1300, y: 280, w: 240, h: 20, type: "thin" },
      { x: 460, y: 320, w: 680, h: 20, type: "thin" }
    ],
    boxes: [
      { x: 480, y: 420, tnt: true },
      { x: 600, y: 420, tnt: true },
      { x: 720, y: 420, tnt: true },
      { x: 880, y: 420, tnt: true },
      { x: 1e3, y: 420, tnt: true },
      { x: 1120, y: 420, tnt: true },
      { x: 620, y: 270, tnt: true },
      { x: 800, y: 270, tnt: true },
      { x: 980, y: 270, tnt: true }
    ]
  },
  // 34. PINBALL ARENA — Glowing Neon Pinball Bumpers + Ricochet Bullets + Flippers!
  {
    id: "pinball_arena",
    name: "PINBALL ARENA",
    theme: "neon",
    spawnPoints: [
      { x: 200, y: 380 },
      { x: 1400, y: 380 },
      { x: 540, y: 380 },
      { x: 1060, y: 380 }
    ],
    platforms: [
      // Base flipper decks
      { x: 80, y: 470, w: 320, h: 22 },
      { x: 1200, y: 470, w: 320, h: 22 },
      { x: 480, y: 470, w: 220, h: 20, type: "bounce" },
      { x: 900, y: 470, w: 220, h: 20, type: "bounce" },
      // Center launch pad
      { x: 740, y: 420, w: 120, h: 18, type: "bounce" },
      // 6 Glowing Circular Pinball Bumpers (360° player launch + bullet ricochet!)
      { x: 350, y: 270, w: 68, h: 68, r: 34, type: "bumper", power: 18, col: "#f43f5e" },
      { x: 1182, y: 270, w: 68, h: 68, r: 34, type: "bumper", power: 18, col: "#f43f5e" },
      { x: 600, y: 170, w: 72, h: 72, r: 36, type: "bumper", power: 19, col: "#38bdf8" },
      { x: 928, y: 170, w: 72, h: 72, r: 36, type: "bumper", power: 19, col: "#38bdf8" },
      { x: 762, y: 265, w: 76, h: 76, r: 38, type: "bumper", power: 20, col: "#facc15" },
      { x: 768, y: 95, w: 64, h: 64, r: 32, type: "bumper", power: 18, col: "#a855f7" },
      // Side bumper walls
      { x: 130, y: 180, w: 56, h: 56, r: 28, type: "bumper", power: 17, col: "#22d3ee" },
      { x: 1414, y: 180, w: 56, h: 56, r: 28, type: "bumper", power: 17, col: "#22d3ee" }
    ]
  },
  // 35. SUDDEN DEATH: 1 HP — One Single Hit Kills! High-Tension 5-Second Duels!
  {
    id: "one_hp_duel",
    name: "1 HP SUDDEN DEATH",
    theme: "dark",
    mutator: "one_hp",
    noDrops: true,
    spawnPoints: [
      { x: 220, y: 390 },
      { x: 1380, y: 390 },
      { x: 540, y: 250 },
      { x: 1060, y: 250 }
    ],
    platforms: [
      { x: 120, y: 470, w: 1360, h: 36 },
      { x: 400, y: 330, w: 280, h: 18, type: "thin" },
      { x: 920, y: 330, w: 280, h: 18, type: "thin" },
      { x: 660, y: 210, w: 280, h: 18, type: "thin" }
    ],
    decors: [
      { type: "rock", x: 700, y: 470, w: 65, h: 55 },
      { type: "rock", x: 900, y: 470, w: 65, h: 55 }
    ]
  },
  // 36. GLITCH LAB — Periodic Inverted Controls Every 7 Seconds!
  {
    id: "glitch_lab",
    name: "GLITCH LAB",
    theme: "neon",
    mutator: "glitch_lab",
    spawnPoints: [
      { x: 200, y: 390 },
      { x: 1400, y: 390 },
      { x: 560, y: 230 },
      { x: 1040, y: 230 }
    ],
    decors: [
      { type: "street_lamp", x: 150, y: 470, w: 34, h: 92 },
      { type: "street_lamp", x: 1450, y: 470, w: 34, h: 92 }
    ],
    platforms: [
      { x: 100, y: 470, w: 1400, h: 36 },
      { x: 420, y: 310, w: 280, h: 20, type: "thin" },
      { x: 900, y: 310, w: 280, h: 20, type: "thin" },
      { x: 680, y: 190, w: 240, h: 18, type: "thin" },
      { x: 750, y: 452, w: 100, h: 18, type: "bounce" }
    ]
  },
  // 37. ZERO-G OVERDRIVE — Ultra Low Gravity + Permanent Adrenaline Speed!
  {
    id: "zero_g_overdrive",
    name: "ZERO-G OVERDRIVE",
    theme: "space",
    gravity: 0.22,
    mutator: "zero_g_overdrive",
    spawnPoints: [
      { x: 220, y: 380 },
      { x: 1380, y: 380 },
      { x: 580, y: 180 },
      { x: 1020, y: 180 }
    ],
    platforms: [
      { x: 100, y: 460, w: 280, h: 24 },
      { x: 1220, y: 460, w: 280, h: 24 },
      { x: 640, y: 460, w: 320, h: 24 },
      { x: 460, y: 260, w: 240, h: 18, type: "thin" },
      { x: 900, y: 260, w: 240, h: 18, type: "thin" },
      { x: 680, y: 140, w: 240, h: 18, type: "thin" }
    ]
  },
  // 38. SHATTER BRIDGE — One Giant Seamless Ice Bridge + Grenades! Carve Holes Anywhere!
  {
    id: "shatter_bridge",
    name: "SHATTER BRIDGE",
    theme: "ice",
    noDrops: true,
    defaultWeapon: "grenade",
    spawnPoints: [
      { x: 220, y: 360 },
      { x: 1380, y: 360 },
      { x: 580, y: 360 },
      { x: 1020, y: 360 }
    ],
    platforms: [
      { x: 100, y: 440, w: 1400, h: 24, type: "glass", breakable: true, hp: 40 },
      { x: 380, y: 280, w: 840, h: 20, type: "glass", breakable: true, hp: 35 }
    ],
    fixedWeapons: [
      { x: 800, y: 230, type: "rocket" }
    ]
  },
  // 39. ICE PRISON — 100% Solid Glacier Ice (No Bedrock!) + Shotguns + Center M4 Air Cave + Falling Weapon Drops!
  {
    id: "ice_prison",
    name: "ICE PRISON",
    theme: "ice",
    defaultWeapon: "shotgun",
    spawnPoints: [
      { x: 200, y: 390 },
      { x: 1400, y: 390 },
      { x: 200, y: 200 },
      { x: 1400, y: 200 }
    ],
    platforms: [
      { x: 80, y: 100, w: 1440, h: 420, type: "glass", breakable: true }
    ],
    iceCarves: [
      { x: 216, y: 416, r: 64, s: 11 },
      { x: 1416, y: 416, r: 64, s: 23 },
      { x: 216, y: 226, r: 64, s: 37 },
      { x: 1416, y: 226, r: 64, s: 53 },
      { x: 800, y: 310, r: 60, s: 79 }
    ],
    fixedWeapons: [
      { x: 780, y: 342, type: "m4" }
    ]
  },
  // 40. THUNDER DOME — Lightning Strikes Random Columns Every 4 Seconds!
  {
    id: "thunder_dome",
    name: "THUNDER DOME",
    theme: "urban",
    mutator: "thunder_dome",
    spawnPoints: [
      { x: 220, y: 390 },
      { x: 1380, y: 390 },
      { x: 560, y: 240 },
      { x: 1040, y: 240 }
    ],
    decors: [
      { type: "antenna", x: 140, y: 470, w: 28, h: 74 },
      { type: "antenna", x: 1460, y: 470, w: 28, h: 74 }
    ],
    platforms: [
      { x: 100, y: 470, w: 1400, h: 38 },
      { x: 400, y: 320, w: 300, h: 20, type: "thin" },
      { x: 900, y: 320, w: 300, h: 20, type: "thin" },
      { x: 660, y: 190, w: 280, h: 18, type: "thin" }
    ]
  },
  // 41. WIND CANYON — Periodic Gale-Force Winds Blow Players Toward the Cliff! Crouch to Anchor!
  {
    id: "wind_canyon",
    name: "WIND CANYON",
    theme: "desert",
    mutator: "wind_canyon",
    spawnPoints: [
      { x: 420, y: 390 },
      { x: 1180, y: 390 },
      { x: 640, y: 240 },
      { x: 960, y: 240 }
    ],
    platforms: [
      { x: 280, y: 470, w: 1040, h: 38 },
      { x: 500, y: 320, w: 600, h: 20, type: "thin" },
      { x: 680, y: 190, w: 240, h: 18, type: "thin" }
    ],
    decors: [
      { type: "rock", x: 560, y: 470, w: 75, h: 65 },
      { type: "rock", x: 1040, y: 470, w: 75, h: 65 }
    ]
  },
  // 42. GRAVITY PULSE — Alternates Between Heavy Gravity (1.45x) and Low Gravity (0.24x)!
  {
    id: "gravity_pulse",
    name: "GRAVITY PULSE",
    theme: "space",
    mutator: "gravity_pulse",
    spawnPoints: [
      { x: 220, y: 390 },
      { x: 1380, y: 390 },
      { x: 560, y: 240 },
      { x: 1040, y: 240 }
    ],
    platforms: [
      { x: 100, y: 470, w: 1400, h: 36 },
      { x: 400, y: 320, w: 300, h: 20, type: "thin" },
      { x: 900, y: 320, w: 300, h: 20, type: "thin" },
      { x: 640, y: 180, w: 320, h: 18, type: "thin" }
    ]
  },
  // 43. KING'S CROWN — Hold the Golden Throne Platform to Heal & Gain Speed!
  {
    id: "kings_crown",
    name: "KING'S CROWN",
    theme: "sky",
    mutator: "kings_crown",
    spawnPoints: [
      { x: 200, y: 390 },
      { x: 1400, y: 390 },
      { x: 460, y: 280 },
      { x: 1140, y: 280 }
    ],
    decors: [
      { type: "broken_pillar", x: 150, y: 470, w: 38, h: 68 },
      { type: "lantern_post", x: 320, y: 470, w: 38, h: 82 },
      { type: "lantern_post", x: 1280, y: 470, w: 38, h: 82 },
      { type: "broken_pillar", x: 1450, y: 470, w: 38, h: 68 }
    ],
    platforms: [
      { x: 100, y: 470, w: 1400, h: 38 },
      { x: 340, y: 360, w: 240, h: 20, type: "thin" },
      { x: 1020, y: 360, w: 240, h: 20, type: "thin" },
      // The Golden Crown Throne!
      { x: 670, y: 210, w: 260, h: 22, _isCrown: true },
      { x: 260, y: 452, w: 90, h: 18, type: "bounce" },
      { x: 1250, y: 452, w: 90, h: 18, type: "bounce" }
    ]
  },
  // 44. SPLEEF ARENA — 3 Giant Seamless Ice Layers + Shotguns! Blast Holes Under Opponents!
  {
    id: "spleef_arena",
    name: "SPLEEF ARENA",
    theme: "ice",
    noDrops: true,
    defaultWeapon: "shotgun",
    mutator: "spleef",
    spawnPoints: [
      { x: 340, y: 120 },
      { x: 1260, y: 120 },
      { x: 620, y: 120 },
      { x: 980, y: 120 }
    ],
    platforms: [
      { x: 200, y: 200, w: 1200, h: 22, type: "glass", breakable: true, hp: 35 },
      { x: 200, y: 330, w: 1200, h: 22, type: "glass", breakable: true, hp: 35 },
      { x: 200, y: 460, w: 1200, h: 22, type: "glass", breakable: true, hp: 35 }
    ]
  },
  // 45. TOXIC CAGE — 4-Walled Enclosed Chamber! Rising Toxic Gas — Climb & Survive!
  {
    id: "toxic_cage",
    name: "TOXIC CAGE",
    theme: "dark",
    noDrops: true,
    hazard: "poison_rise",
    spawnPoints: [
      { x: 260, y: 580 },
      { x: 1340, y: 580 },
      { x: 560, y: 580 },
      { x: 1040, y: 580 }
    ],
    platforms: [
      // 4-walled sealed cage (no escape!)
      { x: 100, y: 650, w: 1400, h: 42 },
      { x: 100, y: 40, w: 1400, h: 32 },
      { x: 100, y: 40, w: 36, h: 652 },
      { x: 1464, y: 40, w: 36, h: 652 },
      // Lower bounce pads to climb fast
      { x: 320, y: 632, w: 92, h: 18, type: "bounce" },
      { x: 1188, y: 632, w: 92, h: 18, type: "bounce" },
      // Tier 2
      { x: 220, y: 515, w: 340, h: 20, type: "thin" },
      { x: 1040, y: 515, w: 340, h: 20, type: "thin" },
      { x: 640, y: 535, w: 320, h: 20, type: "thin" },
      // Tier 3 (breakable glass catwalks!)
      { x: 320, y: 390, w: 340, h: 20, type: "glass", breakable: true, hp: 40 },
      { x: 940, y: 390, w: 340, h: 20, type: "glass", breakable: true, hp: 40 },
      // Tier 4
      { x: 460, y: 270, w: 220, h: 18, type: "thin" },
      { x: 920, y: 270, w: 220, h: 18, type: "thin" },
      // Final tiny safe summit
      { x: 685, y: 165, w: 230, h: 20, type: "thin" }
    ]
  },
  // 46. HOT POTATO — 7s Ticking Bomb Tag! Buffs & Freeze Bombs Only — Pass or Explode!
  {
    id: "hot_potato",
    name: "HOT POTATO",
    theme: "urban",
    noDrops: true,
    mutator: "hot_potato",
    spawnPoints: [
      { x: 220, y: 410 },
      { x: 1380, y: 410 },
      { x: 520, y: 220 },
      { x: 1080, y: 220 }
    ],
    platforms: [
      { x: 100, y: 490, w: 1400, h: 36 },
      { x: 200, y: 360, w: 280, h: 20, type: "thin" },
      { x: 1120, y: 360, w: 280, h: 20, type: "thin" },
      { x: 600, y: 340, w: 400, h: 20, type: "thin" },
      { x: 360, y: 225, w: 300, h: 18, type: "thin" },
      { x: 940, y: 225, w: 300, h: 18, type: "thin" },
      { x: 680, y: 125, w: 240, h: 18, type: "thin" },
      { x: 140, y: 472, w: 96, h: 18, type: "bounce" },
      { x: 1364, y: 472, w: 96, h: 18, type: "bounce" },
      { x: 752, y: 472, w: 96, h: 18, type: "bounce" }
    ]
  },
  // 47. BLACK HOLE CORE — Growing Central Singularity! Pulls Players, Crates & Curves Bullets!
  {
    id: "black_hole",
    name: "BLACK HOLE CORE",
    theme: "space",
    mutator: "black_hole",
    spawnPoints: [
      { x: 220, y: 400 },
      { x: 1380, y: 400 },
      { x: 280, y: 160 },
      { x: 1320, y: 160 }
    ],
    platforms: [
      { x: 80, y: 480, w: 360, h: 28 },
      { x: 1160, y: 480, w: 360, h: 28 },
      { x: 140, y: 230, w: 300, h: 22, type: "thin" },
      { x: 1160, y: 230, w: 300, h: 22, type: "thin" },
      { x: 560, y: 540, w: 480, h: 22, type: "thin" },
      { x: 620, y: 120, w: 360, h: 20, type: "thin" },
      { x: 100, y: 462, w: 90, h: 18, type: "bounce" },
      { x: 1410, y: 462, w: 90, h: 18, type: "bounce" }
    ],
    boxes: [
      { x: 350, y: 430 },
      { x: 1210, y: 430 }
    ]
  },
  // 48. PORTAL LAB — 2 Single-Use Blue & Orange Portal Devices! Players & Projectiles Warp!
  {
    id: "portal_arena",
    name: "PORTAL LAB",
    theme: "neon",
    noDrops: true,
    mutator: "portal_lab",
    spawnPoints: [
      { x: 220, y: 410 },
      { x: 1380, y: 410 },
      { x: 380, y: 180 },
      { x: 1220, y: 180 }
    ],
    decors: [
      { type: "street_lamp", x: 130, y: 490, w: 34, h: 92 },
      { type: "street_lamp", x: 1470, y: 490, w: 34, h: 92 }
    ],
    platforms: [
      // Outer lab walls & floor (great surfaces to stick portals!)
      { x: 80, y: 490, w: 1440, h: 36 },
      { x: 80, y: 70, w: 32, h: 456 },
      { x: 1488, y: 70, w: 32, h: 456 },
      { x: 80, y: 70, w: 1440, h: 28 },
      // Center cover pillars & multi-tier decks
      { x: 500, y: 340, w: 600, h: 22, type: "thin" },
      { x: 220, y: 250, w: 280, h: 20, type: "thin" },
      { x: 1100, y: 250, w: 280, h: 20, type: "thin" },
      { x: 650, y: 185, w: 300, h: 20, type: "thin" },
      { x: 785, y: 362, w: 30, h: 128 }
    ],
    fixedWeapons: [
      { type: "portal_blue", x: 560, y: 285 },
      { type: "portal_orange", x: 1040, y: 285 },
      { type: "ak47", x: 340, y: 205 },
      { type: "shotgun", x: 1260, y: 205 },
      { type: "awp", x: 800, y: 140 },
      { type: "rocket", x: 640, y: 440 },
      { type: "laser", x: 960, y: 440 }
    ]
  },
  // 49. CONVEYOR FACTORY — Pure Inward Conveyor Belts & Off-Screen Crate Waves Falling Into Central Pit!
  {
    id: "conveyor_factory",
    name: "CONVEYOR FACTORY",
    theme: "industrial",
    noDrops: true,
    mutator: "conveyor_factory",
    spawnPoints: [
      { x: 220, y: 400 },
      { x: 470, y: 400 },
      { x: 1130, y: 400 },
      { x: 1380, y: 400 }
    ],
    platforms: [
      // ONLY the 2 long inward conveyor belts extending off-screen for crate arrivals!
      { x: -240, y: 470, w: 910, h: 36, type: "conveyor", beltSpeed: 2.8 },
      { x: 930, y: 470, w: 910, h: 36, type: "conveyor", beltSpeed: -2.8 },
      { x: -92, y: 396, w: 72, h: 72, r: 36, type: "bumper", power: 21, pushDir: 1, col: "#f59e0b" },
      { x: -92, y: 316, w: 72, h: 72, r: 36, type: "bumper", power: 21, pushDir: 1, col: "#f59e0b" },
      { x: -92, y: 236, w: 72, h: 72, r: 36, type: "bumper", power: 21, pushDir: 1, col: "#f59e0b" },
      { x: -92, y: 156, w: 72, h: 72, r: 36, type: "bumper", power: 21, pushDir: 1, col: "#f59e0b" },
      { x: 1620, y: 396, w: 72, h: 72, r: 36, type: "bumper", power: 21, pushDir: -1, col: "#f59e0b" },
      { x: 1620, y: 316, w: 72, h: 72, r: 36, type: "bumper", power: 21, pushDir: -1, col: "#f59e0b" },
      { x: 1620, y: 236, w: 72, h: 72, r: 36, type: "bumper", power: 21, pushDir: -1, col: "#f59e0b" },
      { x: 1620, y: 156, w: 72, h: 72, r: 36, type: "bumper", power: 21, pushDir: -1, col: "#f59e0b" }
    ]
  }
];
const TEAM_STAGES = [
  {
    id: "team_fortress",
    name: "SKY FORTRESS",
    theme: "sky",
    width: 3800,
    height: 1200,
    spawnPoints: [],
    decors: [
      { type: "grass_tuft", x: 140, y: 820, w: 34, h: 20 },
      { type: "grass_tuft", x: 690, y: 820, w: 32, h: 18 },
      { type: "grass_tuft", x: 3110, y: 820, w: 32, h: 18 },
      { type: "grass_tuft", x: 3660, y: 820, w: 34, h: 20 },
      { type: "grass_tuft", x: 1650, y: 620, w: 30, h: 18 },
      { type: "grass_tuft", x: 2150, y: 620, w: 30, h: 18 }
    ],
    redSpawns: [
      { x: 180, y: 740 },
      { x: 340, y: 740 },
      { x: 500, y: 740 },
      { x: 260, y: 580 },
      { x: 440, y: 580 }
    ],
    blueSpawns: [
      { x: 3620, y: 740 },
      { x: 3460, y: 740 },
      { x: 3300, y: 740 },
      { x: 3540, y: 580 },
      { x: 3360, y: 580 }
    ],
    platforms: [
      // Bases (ground)
      { x: 80, y: 820, w: 680, h: 42 },
      { x: 3040, y: 820, w: 680, h: 42 },
      // Base mid decks (step up 150px, thin for easy drop-down)
      { x: 140, y: 670, w: 520, h: 26, type: "thin" },
      { x: 3140, y: 670, w: 520, h: 26, type: "thin" },
      // Connector lower lane (gap 80px, step 40px)
      { x: 840, y: 860, w: 520, h: 34 },
      { x: 2440, y: 860, w: 520, h: 34 },
      // Open-sky bounce pads on connector inner sides (no solid ceiling above)
      { x: 1240, y: 840, w: 96, h: 20, type: "bounce" },
      { x: 2464, y: 840, w: 96, h: 20, type: "bounce" },
      // Upper lane bridges (connected forward to mid, step <= 140px)
      { x: 760, y: 560, w: 420, h: 24, type: "thin" },
      { x: 2620, y: 560, w: 420, h: 24, type: "thin" },
      { x: 1260, y: 640, w: 300, h: 24, type: "thin" },
      { x: 2240, y: 640, w: 300, h: 24, type: "thin" },
      // Center lower deck (gap 120px)
      { x: 1480, y: 900, w: 840, h: 38 },
      // Center step thin platforms (between lower & mid, open flanks)
      { x: 1460, y: 760, w: 260, h: 22, type: "thin" },
      { x: 2080, y: 760, w: 260, h: 22, type: "thin" },
      // Center mid deck (step 140px up from thin)
      { x: 1580, y: 620, w: 640, h: 30 },
      // Center high sniper deck (step 150px up)
      { x: 1680, y: 470, w: 440, h: 26, type: "thin" }
    ],
    fixedWeapons: [
      { x: 1900, y: 420, type: "awp" },
      { x: 1900, y: 570, type: "laser" },
      { x: 1900, y: 850, type: "rocket" },
      { x: 1400, y: 590, type: "harpoon" },
      { x: 2400, y: 590, type: "harpoon" },
      { x: 1560, y: 710, type: "hammer" },
      { x: 2240, y: 710, type: "hammer" },
      { x: 260, y: 620, type: "bow" },
      { x: 3540, y: 620, type: "bow" },
      { x: 460, y: 620, type: "m4" },
      { x: 3340, y: 620, type: "m4" },
      { x: 240, y: 770, type: "ak47" },
      { x: 3560, y: 770, type: "ak47" },
      { x: 480, y: 770, type: "shotgun" },
      { x: 3320, y: 770, type: "shotgun" },
      { x: 960, y: 810, type: "grenade" },
      { x: 2840, y: 810, type: "grenade" }
    ],
    boxes: [
      { x: 580, y: 770 },
      { x: 3220, y: 770 },
      { x: 940, y: 510 },
      { x: 2860, y: 510 },
      { x: 1760, y: 570 },
      { x: 2040, y: 570 }
    ]
  },
  {
    id: "team_citadel",
    name: "GLACIER CITADEL",
    theme: "ice",
    width: 3800,
    height: 1150,
    spawnPoints: [],
    decors: [
      { type: "ice_crystal", x: 120, y: 920, w: 46, h: 60 },
      { type: "snow_pile", x: 620, y: 920, w: 86, h: 18 },
      { type: "snow_pile", x: 3180, y: 920, w: 86, h: 18 },
      { type: "ice_crystal", x: 3680, y: 920, w: 46, h: 60 },
      { type: "ice_crystal", x: 1380, y: 660, w: 38, h: 50 },
      { type: "snow_pile", x: 1900, y: 660, w: 92, h: 18 },
      { type: "ice_crystal", x: 2420, y: 660, w: 38, h: 50 }
    ],
    redSpawns: [
      { x: 160, y: 840 },
      { x: 320, y: 840 },
      { x: 480, y: 840 },
      { x: 240, y: 680 },
      { x: 420, y: 680 }
    ],
    blueSpawns: [
      { x: 3640, y: 840 },
      { x: 3480, y: 840 },
      { x: 3320, y: 840 },
      { x: 3560, y: 680 },
      { x: 3380, y: 680 }
    ],
    platforms: [
      // Bases & continuous lower floor
      { x: 0, y: 920, w: 980, h: 52 },
      { x: 2820, y: 920, w: 980, h: 52 },
      { x: 980, y: 950, w: 1840, h: 40 },
      // Base upper decks (step 150px)
      { x: 120, y: 770, w: 540, h: 26, type: "thin" },
      { x: 3140, y: 770, w: 540, h: 26, type: "thin" },
      // Forward bridge step platforms (connected both ways, step <= 140px)
      { x: 740, y: 660, w: 460, h: 26, type: "thin" },
      { x: 2600, y: 660, w: 460, h: 26, type: "thin" },
      // Center mid deck (step 140px via thin bridges)
      { x: 1280, y: 660, w: 1240, h: 32 },
      // Glass destructible walls in mid (wide enough, not narrow pillars)
      { x: 1460, y: 460, w: 120, h: 200, type: "glass", breakable: true },
      { x: 2220, y: 460, w: 120, h: 200, type: "glass", breakable: true },
      // Upper wing decks (step 140px above mid)
      { x: 1020, y: 520, w: 380, h: 24, type: "thin" },
      { x: 2400, y: 520, w: 380, h: 24, type: "thin" },
      // High center crown deck (step 140px above wings)
      { x: 1620, y: 380, w: 560, h: 26, type: "thin" },
      // Lower-to-mid step thin decks
      { x: 1460, y: 810, w: 300, h: 22, type: "thin" },
      { x: 2040, y: 810, w: 300, h: 22, type: "thin" }
    ],
    fixedWeapons: [
      { x: 1900, y: 330, type: "awp" },
      { x: 1900, y: 610, type: "ice_staff" },
      { x: 1900, y: 900, type: "blood_staff" },
      { x: 1680, y: 610, type: "hammer" },
      { x: 2120, y: 610, type: "hammer" },
      { x: 1200, y: 470, type: "harpoon" },
      { x: 2600, y: 470, type: "harpoon" },
      { x: 960, y: 610, type: "freeze" },
      { x: 2840, y: 610, type: "freeze" },
      { x: 240, y: 720, type: "ak47" },
      { x: 3560, y: 720, type: "ak47" },
      { x: 460, y: 720, type: "m4" },
      { x: 3340, y: 720, type: "m4" },
      { x: 320, y: 870, type: "shotgun" },
      { x: 3480, y: 870, type: "shotgun" },
      { x: 540, y: 870, type: "sword" },
      { x: 3260, y: 870, type: "sword" }
    ],
    boxes: [
      { x: 700, y: 870 },
      { x: 3100, y: 870 },
      { x: 1380, y: 610 },
      { x: 2420, y: 610 },
      { x: 1800, y: 610 },
      { x: 2000, y: 610 }
    ]
  },
  {
    id: "team_battleground",
    name: "VOLCANO FOUNDRY",
    theme: "volcano",
    width: 3800,
    height: 1200,
    spawnPoints: [],
    decors: [
      { type: "charred_pillar", x: 120, y: 840, w: 34, h: 68 },
      { type: "charred_pillar", x: 3680, y: 840, w: 34, h: 68 },
      { type: "charred_pillar", x: 1620, y: 670, w: 30, h: 58 },
      { type: "charred_pillar", x: 2180, y: 670, w: 30, h: 58 }
    ],
    redSpawns: [
      { x: 160, y: 600 },
      { x: 320, y: 600 },
      { x: 480, y: 600 },
      { x: 260, y: 760 },
      { x: 440, y: 760 }
    ],
    blueSpawns: [
      { x: 3640, y: 600 },
      { x: 3480, y: 600 },
      { x: 3320, y: 600 },
      { x: 3540, y: 760 },
      { x: 3360, y: 760 }
    ],
    platforms: [
      // Bases (ground)
      { x: 60, y: 840, w: 680, h: 38 },
      { x: 3060, y: 840, w: 680, h: 38 },
      // Base upper decks (step 150px, thin for drop-through)
      { x: 120, y: 690, w: 540, h: 26, type: "thin" },
      { x: 3140, y: 690, w: 540, h: 26, type: "thin" },
      // Connector decks (gap 100px, step 60px down)
      { x: 840, y: 900, w: 520, h: 34 },
      { x: 2440, y: 900, w: 520, h: 34 },
      // Open-sky bounce pads on inner edge of connectors (no solid ceiling above)
      { x: 1240, y: 880, w: 96, h: 20, type: "bounce" },
      { x: 2464, y: 880, w: 96, h: 20, type: "bounce" },
      // Rotating bridges (optional high lane, clear of bounce pads)
      { x: 1020, y: 620, w: 300, h: 24, type: "rotating", rotSpeed: 0.014 },
      { x: 2480, y: 620, w: 300, h: 24, type: "rotating", rotSpeed: -0.014 },
      // Upper wing decks (step 150px above mid decks)
      { x: 760, y: 540, w: 360, h: 24, type: "thin" },
      { x: 2680, y: 540, w: 360, h: 24, type: "thin" },
      // Center bottom floor (gap 120px, NO bounce pad under solid ceiling!)
      { x: 1480, y: 950, w: 840, h: 38 },
      // Center step thin platforms (easy climb from bottom to mid)
      { x: 1420, y: 810, w: 280, h: 22, type: "thin" },
      { x: 2100, y: 810, w: 280, h: 22, type: "thin" },
      // Center main mid deck (step 140px above thin steps)
      { x: 1560, y: 670, w: 680, h: 32 },
      // Center high deck (step 150px above mid)
      { x: 1640, y: 520, w: 520, h: 26, type: "thin" }
    ],
    fixedWeapons: [
      { x: 1900, y: 470, type: "awp" },
      { x: 1900, y: 620, type: "rocket" },
      { x: 1900, y: 900, type: "hammer" },
      { x: 960, y: 490, type: "harpoon" },
      { x: 2840, y: 490, type: "harpoon" },
      { x: 1060, y: 850, type: "grenade" },
      { x: 2740, y: 850, type: "grenade" },
      { x: 280, y: 640, type: "m4" },
      { x: 3520, y: 640, type: "m4" },
      { x: 480, y: 640, type: "bow" },
      { x: 3320, y: 640, type: "bow" },
      { x: 300, y: 790, type: "ak47" },
      { x: 3500, y: 790, type: "ak47" },
      { x: 500, y: 790, type: "shotgun" },
      { x: 3300, y: 790, type: "shotgun" }
    ],
    boxes: [
      { x: 960, y: 850, tnt: true },
      { x: 2840, y: 850, tnt: true },
      { x: 1740, y: 620, tnt: true },
      { x: 2060, y: 620, tnt: true },
      { x: 1760, y: 470 },
      { x: 2040, y: 470 }
    ]
  },
  {
    id: "team_neon",
    name: "NEON METROPOLIS",
    theme: "neon",
    width: 4000,
    height: 1150,
    spawnPoints: [],
    decors: [
      { type: "antenna", x: 90, y: 920, w: 30, h: 82 },
      { type: "street_lamp", x: 260, y: 920, w: 36, h: 100 },
      { type: "street_lamp", x: 3740, y: 920, w: 36, h: 100 },
      { type: "antenna", x: 3910, y: 920, w: 30, h: 82 },
      { type: "street_lamp", x: 1600, y: 680, w: 34, h: 96 },
      { type: "street_lamp", x: 2400, y: 680, w: 34, h: 96 }
    ],
    redSpawns: [
      { x: 160, y: 840 },
      { x: 320, y: 840 },
      { x: 480, y: 840 },
      { x: 240, y: 690 },
      { x: 420, y: 690 }
    ],
    blueSpawns: [
      { x: 3840, y: 840 },
      { x: 3680, y: 840 },
      { x: 3520, y: 840 },
      { x: 3760, y: 690 },
      { x: 3580, y: 690 }
    ],
    platforms: [
      // Continuous ground lane
      { x: 0, y: 920, w: 1100, h: 52 },
      { x: 2900, y: 920, w: 1100, h: 52 },
      { x: 1100, y: 950, w: 1800, h: 42 },
      // Base upper decks (step 150px)
      { x: 100, y: 770, w: 580, h: 26, type: "thin" },
      { x: 3320, y: 770, w: 580, h: 26, type: "thin" },
      // Mid-lane connectors (connected left-to-right, step <= 140px)
      { x: 780, y: 680, w: 520, h: 26, type: "thin" },
      { x: 2700, y: 680, w: 520, h: 26, type: "thin" },
      // Upper wing decks (step 140px above connectors)
      { x: 1080, y: 540, w: 520, h: 26, type: "thin" },
      { x: 2400, y: 540, w: 520, h: 26, type: "thin" },
      // Center lower step decks (step 140px up from ground)
      { x: 1440, y: 810, w: 340, h: 22, type: "thin" },
      { x: 2220, y: 810, w: 340, h: 22, type: "thin" },
      // Center main deck (step 130px above lower step decks)
      { x: 1480, y: 680, w: 1040, h: 28 },
      // Center upper deck (step 140px above main deck)
      { x: 1740, y: 540, w: 520, h: 26, type: "thin" },
      // Center crown deck (step 140px above upper deck)
      { x: 1760, y: 400, w: 480, h: 26, type: "thin" }
    ],
    fixedWeapons: [
      { x: 2000, y: 350, type: "awp" },
      { x: 2000, y: 490, type: "lightning_staff" },
      { x: 2000, y: 630, type: "laser" },
      { x: 1320, y: 490, type: "harpoon" },
      { x: 2680, y: 490, type: "harpoon" },
      { x: 1720, y: 900, type: "blood_staff" },
      { x: 2280, y: 900, type: "blood_staff" },
      { x: 300, y: 720, type: "m4" },
      { x: 3700, y: 720, type: "m4" },
      { x: 520, y: 720, type: "shotgun" },
      { x: 3480, y: 720, type: "shotgun" },
      { x: 260, y: 870, type: "ak47" },
      { x: 3740, y: 870, type: "ak47" },
      { x: 540, y: 870, type: "sword" },
      { x: 3460, y: 870, type: "sword" },
      { x: 1040, y: 630, type: "grenade" },
      { x: 2960, y: 630, type: "grenade" }
    ],
    boxes: [
      { x: 760, y: 870 },
      { x: 3240, y: 870 },
      { x: 1220, y: 490 },
      { x: 2780, y: 490 },
      { x: 1840, y: 490 },
      { x: 2160, y: 490 }
    ]
  },
  {
    id: "team_bastion",
    name: "IRON BASTION",
    theme: "dungeon",
    width: 4200,
    height: 1200,
    spawnPoints: [],
    decors: [
      { type: "broken_pillar", x: 130, y: 960, w: 40, h: 72 },
      { type: "lantern_post", x: 540, y: 960, w: 40, h: 88 },
      { type: "lantern_post", x: 3660, y: 960, w: 40, h: 88 },
      { type: "broken_pillar", x: 4070, y: 960, w: 40, h: 72 },
      { type: "broken_pillar", x: 1560, y: 720, w: 36, h: 64 },
      { type: "lantern_post", x: 2100, y: 720, w: 38, h: 84 },
      { type: "broken_pillar", x: 2640, y: 720, w: 36, h: 64 }
    ],
    redSpawns: [
      { x: 180, y: 880 },
      { x: 360, y: 880 },
      { x: 540, y: 880 },
      { x: 280, y: 730 },
      { x: 460, y: 730 }
    ],
    blueSpawns: [
      { x: 4020, y: 880 },
      { x: 3840, y: 880 },
      { x: 3660, y: 880 },
      { x: 3920, y: 730 },
      { x: 3740, y: 730 }
    ],
    platforms: [
      // Bases (ground)
      { x: 0, y: 960, w: 1160, h: 56 },
      { x: 3040, y: 960, w: 1160, h: 56 },
      // Continuous center ground (gap 120px)
      { x: 1280, y: 1000, w: 1640, h: 42 },
      // Base upper decks (step 140px, thin for drop-down, clear of back wall)
      { x: 260, y: 820, w: 500, h: 26, type: "thin" },
      { x: 3440, y: 820, w: 500, h: 26, type: "thin" },
      // Connector bridges (step 150px, connected forward)
      { x: 860, y: 740, w: 480, h: 24, type: "thin" },
      { x: 2860, y: 740, w: 480, h: 24, type: "thin" },
      // Open-sky bounce pads on base outer edges (no solid ceiling above)
      { x: 960, y: 940, w: 96, h: 20, type: "bounce" },
      { x: 3144, y: 940, w: 96, h: 20, type: "bounce" },
      // Upper connector wing decks (step 150px above bridges)
      { x: 1080, y: 590, w: 380, h: 24, type: "thin" },
      { x: 2740, y: 590, w: 380, h: 24, type: "thin" },
      // Center lower step decks (step 140px above center ground)
      { x: 1520, y: 860, w: 320, h: 22, type: "thin" },
      { x: 2360, y: 860, w: 320, h: 22, type: "thin" },
      // Center main deck (step 140px above thin steps, NO narrow pillars!)
      { x: 1460, y: 720, w: 1280, h: 34 },
      // Center mid-high sniper deck (step 150px above main deck)
      { x: 1840, y: 570, w: 520, h: 26, type: "thin" }
    ],
    fixedWeapons: [
      { x: 2100, y: 520, type: "awp" },
      { x: 2100, y: 670, type: "hammer" },
      { x: 2100, y: 950, type: "rocket" },
      { x: 1820, y: 670, type: "laser" },
      { x: 2380, y: 670, type: "laser" },
      { x: 1240, y: 540, type: "harpoon" },
      { x: 2960, y: 540, type: "harpoon" },
      { x: 280, y: 760, type: "m4" },
      { x: 3920, y: 760, type: "m4" },
      { x: 500, y: 760, type: "shotgun" },
      { x: 3700, y: 760, type: "shotgun" },
      { x: 260, y: 910, type: "ak47" },
      { x: 3940, y: 910, type: "ak47" },
      { x: 520, y: 910, type: "sword" },
      { x: 3680, y: 910, type: "sword" },
      { x: 960, y: 690, type: "bow" },
      { x: 3240, y: 690, type: "bow" }
    ],
    boxes: [
      { x: 700, y: 910 },
      { x: 3500, y: 910 },
      { x: 1720, y: 670 },
      { x: 2480, y: 670 },
      { x: 1960, y: 950, tnt: true },
      { x: 2240, y: 950, tnt: true }
    ]
  },
  {
    id: "team_colossus",
    name: "COLOSSUS ARENA",
    theme: "military",
    width: 5e3,
    height: 1200,
    spawnPoints: [],
    decors: [
      { type: "antenna", x: 130, y: 1000, w: 30, h: 84 },
      { type: "antenna", x: 4870, y: 1000, w: 30, h: 84 },
      { type: "antenna", x: 1580, y: 660, w: 28, h: 74 },
      { type: "antenna", x: 3420, y: 660, w: 28, h: 74 }
    ],
    redSpawns: [
      { x: 200, y: 920 },
      { x: 400, y: 920 },
      { x: 600, y: 920 },
      { x: 300, y: 770 },
      { x: 500, y: 770 }
    ],
    blueSpawns: [
      { x: 4800, y: 920 },
      { x: 4600, y: 920 },
      { x: 4400, y: 920 },
      { x: 4700, y: 770 },
      { x: 4500, y: 770 }
    ],
    platforms: [
      // Continuous ground lane (bases + center floor)
      { x: 0, y: 1e3, w: 1200, h: 60 },
      { x: 3800, y: 1e3, w: 1200, h: 60 },
      { x: 1200, y: 1040, w: 2600, h: 36 },
      // Base upper decks (step 150px, thin so bots drop cleanly, NO dead-end ledges!)
      { x: 180, y: 850, w: 560, h: 26, type: "thin" },
      { x: 4260, y: 850, w: 560, h: 26, type: "thin" },
      // Forward bridge decks from base straight toward mid (NO dead-end plat[1]!)
      { x: 860, y: 760, w: 540, h: 24, type: "thin" },
      { x: 3600, y: 760, w: 540, h: 24, type: "thin" },
      // Center lower deck (step 140px above ground floor)
      { x: 2e3, y: 900, w: 1e3, h: 42 },
      // Open-sky bounce pads on outer sides of base (clean boost toward forward bridges)
      { x: 1080, y: 980, w: 96, h: 20, type: "bounce" },
      { x: 3824, y: 980, w: 96, h: 20, type: "bounce" },
      // Mid-outer main decks (step 140px above bridge decks)
      { x: 1500, y: 660, w: 800, h: 40 },
      { x: 2700, y: 660, w: 800, h: 40 },
      // Center connecting bridge between left/right mid decks (wide, no narrow pillars!)
      { x: 2300, y: 660, w: 400, h: 26, type: "thin" },
      // High center crown deck (step 150px above center bridge)
      { x: 2260, y: 510, w: 480, h: 28, type: "thin" }
    ],
    fixedWeapons: [
      { x: 2500, y: 460, type: "awp" },
      { x: 2500, y: 610, type: "laser" },
      { x: 4500, y: 800, type: "rocket" },
      { x: 500, y: 800, type: "rocket" },
      { x: 300, y: 800, type: "sword" },
      { x: 4700, y: 800, type: "sword" },
      { x: 4400, y: 950, type: "bow" },
      { x: 600, y: 950, type: "bow" },
      { x: 4600, y: 950, type: "m4" },
      { x: 400, y: 950, type: "m4" },
      { x: 4800, y: 950, type: "ak47" },
      { x: 200, y: 950, type: "ak47" },
      { x: 4700, y: 800, type: "shotgun" },
      { x: 300, y: 800, type: "shotgun" }
    ],
    boxes: [
      { x: 1e3, y: 950 },
      { x: 4e3, y: 950 },
      { x: 2e3, y: 610 },
      { x: 3e3, y: 610 },
      { x: 1700, y: 610 },
      { x: 1750, y: 610 },
      { x: 3200, y: 610 },
      { x: 3250, y: 610 },
      { x: 2380, y: 460 },
      { x: 2620, y: 460 }
    ],
    capsules: [],
    traps: []
  }
];
const WARMUP_STAGE = {
  id: "warmup_arena",
  name: "WARMUP ARENA",
  theme: "neon",
  spawnPoints: [
    { x: 280, y: 400 },
    { x: 1320, y: 400 },
    { x: 440, y: 270 },
    { x: 1160, y: 270 }
  ],
  platforms: [
    { x: 140, y: 470, w: 1320, h: 36 },
    { x: 140, y: 270, w: 28, h: 200 },
    { x: 1432, y: 270, w: 28, h: 200 },
    { x: 320, y: 345, w: 250, h: 18, type: "thin" },
    { x: 1030, y: 345, w: 250, h: 18, type: "thin" },
    { x: 640, y: 230, w: 320, h: 18, type: "thin" },
    { x: 590, y: 452, w: 80, h: 18, type: "bounce" },
    { x: 930, y: 452, w: 80, h: 18, type: "bounce" },
    { x: 770, y: 315, w: 60, h: 60, r: 30, type: "bumper", power: 19, col: "#38bdf8" }
  ],
  boxes: [
    { x: 420, y: 418 },
    { x: 775, y: 418 },
    { x: 1130, y: 418 }
  ]
};
const DM_LOADOUT_WEAPONS = [
  "ak47",
  "m4",
  "shotgun",
  "awp",
  "sks",
  "lever",
  "smg_m45",
  "smg_ppsh"
];

const DM_STAGES = [
  {
    id: "dm_colosseum",
    name: "DM COLOSSEUM",
    theme: "sunset",
    width: 3400,
    height: 1400,
    centerSpot: { x: 1700, y: 554 },
    spawnPoints: [
      { x: 260, y: 1020 },
      { x: 3140, y: 1020 },
      { x: 880, y: 1020 },
      { x: 2520, y: 1020 },
      { x: 420, y: 740 },
      { x: 2980, y: 740 },
      { x: 1120, y: 760 },
      { x: 2280, y: 760 },
      { x: 640, y: 480 },
      { x: 2760, y: 480 }
    ],
    platforms: [
      // Spacious lower colosseum floor (3 wide tiers)
      { x: 140, y: 1100, w: 940, h: 42 },
      { x: 1200, y: 1140, w: 1000, h: 42 },
      { x: 2320, y: 1100, w: 940, h: 42 },
      // Side & center bounce pads
      { x: 980, y: 1080, w: 90, h: 20, type: "bounce" },
      { x: 2330, y: 1080, w: 90, h: 20, type: "bounce" },
      { x: 1650, y: 1120, w: 100, h: 20, type: "bounce" },
      // Outer mid decks
      { x: 200, y: 890, w: 540, h: 24, type: "thin" },
      { x: 2660, y: 890, w: 540, h: 24, type: "thin" },
      // Inner mid decks flanking center
      { x: 920, y: 860, w: 480, h: 24, type: "thin" },
      { x: 2000, y: 860, w: 480, h: 24, type: "thin" },
      // Upper balconies
      { x: 420, y: 660, w: 500, h: 24, type: "thin" },
      { x: 2480, y: 660, w: 500, h: 24, type: "thin" },
      // Center King's Crown Altar
      { x: 1380, y: 590, w: 640, h: 28 },
      // High sky bridges
      { x: 1000, y: 420, w: 360, h: 20, type: "thin" },
      { x: 2040, y: 420, w: 360, h: 20, type: "thin" },
      { x: 1520, y: 310, w: 360, h: 20, type: "thin" }
    ],
    decors: [
      { type: "broken_pillar", x: 240, y: 1100, w: 60, h: 92 },
      { type: "broken_pillar", x: 3160, y: 1100, w: 60, h: 92 },
      { type: "lantern_post", x: 1420, y: 590, w: 34, h: 72 },
      { type: "lantern_post", x: 1980, y: 590, w: 34, h: 72 }
    ]
  },
  {
    id: "dm_neon_foundry",
    name: "DM NEON FOUNDRY",
    theme: "neon",
    width: 3400,
    height: 1400,
    centerSpot: { x: 1700, y: 584 },
    spawnPoints: [
      { x: 260, y: 1030 },
      { x: 3140, y: 1030 },
      { x: 960, y: 1030 },
      { x: 2440, y: 1030 },
      { x: 380, y: 740 },
      { x: 3020, y: 740 },
      { x: 1160, y: 760 },
      { x: 2240, y: 760 },
      { x: 640, y: 460 },
      { x: 2760, y: 460 }
    ],
    platforms: [
      // Ground foundry conveyor wings + solid center pit floor
      { x: 140, y: 1110, w: 980, h: 38, type: "conveyor", beltSpeed: 2.6 },
      { x: 1240, y: 1140, w: 920, h: 40 },
      { x: 2280, y: 1110, w: 980, h: 38, type: "conveyor", beltSpeed: -2.6 },
      // Mid decks + inner bridges
      { x: 200, y: 880, w: 540, h: 24, type: "thin" },
      { x: 2660, y: 880, w: 540, h: 24, type: "thin" },
      { x: 900, y: 850, w: 480, h: 22, type: "thin" },
      { x: 2020, y: 850, w: 480, h: 22, type: "thin" },
      // Center suspended control deck
      { x: 1400, y: 620, w: 600, h: 28 },
      // Side bumpers
      { x: 1180, y: 650, w: 64, h: 64, r: 32, type: "bumper", power: 19 },
      { x: 2156, y: 650, w: 64, h: 64, r: 32, type: "bumper", power: 19 },
      // Upper catwalks
      { x: 400, y: 620, w: 520, h: 22, type: "thin" },
      { x: 2480, y: 620, w: 520, h: 22, type: "thin" },
      { x: 940, y: 420, w: 440, h: 22, type: "thin" },
      { x: 2020, y: 420, w: 440, h: 22, type: "thin" },
      // Bounce pads on lower center flanks
      { x: 1260, y: 1120, w: 90, h: 20, type: "bounce" },
      { x: 2050, y: 1120, w: 90, h: 20, type: "bounce" }
    ],
    decors: [
      { type: "antenna", x: 280, y: 880, w: 40, h: 86 },
      { type: "antenna", x: 3120, y: 880, w: 40, h: 86 },
      { type: "lantern_post", x: 1440, y: 620, w: 34, h: 70 },
      { type: "lantern_post", x: 1960, y: 620, w: 34, h: 70 }
    ]
  },
  {
    id: "dm_sky_docks",
    name: "DM SKY DOCKS",
    theme: "sky",
    width: 3400,
    height: 1400,
    centerSpot: { x: 1700, y: 544 },
    spawnPoints: [
      { x: 280, y: 1000 },
      { x: 3120, y: 1000 },
      { x: 960, y: 1030 },
      { x: 2440, y: 1030 },
      { x: 400, y: 720 },
      { x: 3000, y: 720 },
      { x: 1120, y: 740 },
      { x: 2280, y: 740 },
      { x: 760, y: 420 },
      { x: 2640, y: 420 }
    ],
    platforms: [
      // Floating dock piers
      { x: 140, y: 1080, w: 860, h: 38 },
      { x: 1160, y: 1120, w: 1080, h: 38 },
      { x: 2400, y: 1080, w: 860, h: 38 },
      // Mid sky decks
      { x: 220, y: 850, w: 540, h: 22, type: "thin" },
      { x: 2640, y: 850, w: 540, h: 22, type: "thin" },
      { x: 940, y: 840, w: 460, h: 22, type: "thin" },
      { x: 2000, y: 840, w: 460, h: 22, type: "thin" },
      // Center sky altar
      { x: 1380, y: 580, w: 640, h: 28 },
      // High dock islands
      { x: 520, y: 580, w: 480, h: 22, type: "thin" },
      { x: 2400, y: 580, w: 480, h: 22, type: "thin" },
      { x: 1320, y: 360, w: 760, h: 22, type: "thin" },
      // Bounce launchers
      { x: 860, y: 1060, w: 90, h: 20, type: "bounce" },
      { x: 2450, y: 1060, w: 90, h: 20, type: "bounce" },
      { x: 1655, y: 1100, w: 90, h: 20, type: "bounce" }
    ],
    decors: [
      { type: "grass_tuft", x: 220, y: 1080, w: 36, h: 22 },
      { type: "grass_tuft", x: 3180, y: 1080, w: 36, h: 22 },
      { type: "lantern_post", x: 1420, y: 580, w: 34, h: 70 },
      { type: "lantern_post", x: 1980, y: 580, w: 34, h: 70 }
    ]
  }
];

export { STAGES, TEAM_STAGES, DM_STAGES, DM_LOADOUT_WEAPONS, WARMUP_STAGE, FLOOR_Y };
