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
      { x: 645, y: 420 },
      { x: 955, y: 420 }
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
      { x: 705, y: 420 },
      { x: 895, y: 420 },
      { x: 800, y: 260 }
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
      { x: 800, y: 310 },
      { x: 800, y: 190 }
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
  // 12. SAW CORRIDOR — Multi-tier escape chimney shafts, central glass hatch & bottom bounce
  {
    id: "saw_corridor",
    name: "SAW CORRIDOR",
    theme: "dungeon",
    hazard: "saws",
    spawnPoints: [
      { x: 320, y: 400 },
      { x: 1280, y: 400 },
      { x: 450, y: 205 },
      { x: 1150, y: 205 }
    ],
    decors: [
      { type: "broken_pillar", x: 310, y: 470, w: 36, h: 64 },
      { type: "lantern_post", x: 800, y: 470, w: 38, h: 82 },
      { type: "broken_pillar", x: 1290, y: 470, w: 36, h: 64 }
    ],
    platforms: [
      { x: 240, y: 470, w: 1120, h: 36 },
      { x: 750, y: 452, w: 100, h: 18, type: "bounce" },
      // Tier 1: outer thin ledges + twin solid escape shelves + central glass hatch
      { x: 245, y: 375, w: 110, h: 18, type: "thin" },
      { x: 1245, y: 375, w: 110, h: 18, type: "thin" },
      { x: 360, y: 345, w: 300, h: 26 },
      { x: 940, y: 345, w: 300, h: 26 },
      { x: 730, y: 345, w: 140, h: 20, type: "glass", breakable: true, hp: 45 },
      // Tier 2: chimney ledges
      { x: 430, y: 255, w: 150, h: 18, type: "thin" },
      { x: 1020, y: 255, w: 150, h: 18, type: "thin" },
      { x: 660, y: 255, w: 280, h: 18, type: "thin" },
      // Tier 3: top escape perch
      { x: 710, y: 155, w: 180, h: 18, type: "thin" }
    ],
    boxes: [
      { x: 565, y: 440 },
      { x: 1035, y: 440 }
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
  // 16. BLACKOUT LAB — Multi-room stealth bunker with low tunnels, solid dividers & short sightlines
  {
    id: "blackout_lab",
    name: "BLACKOUT LAB",
    theme: "dark",
    hazard: "lights_out",
    spawnPoints: [
      { x: 140, y: 410 },
      { x: 1460, y: 410 },
      { x: 280, y: 170 },
      { x: 1320, y: 170 }
    ],
    decors: [
      { type: "lantern_post", x: 140, y: 470, w: 38, h: 82 },
      { type: "lantern_post", x: 800, y: 470, w: 38, h: 82 },
      { type: "lantern_post", x: 1460, y: 470, w: 38, h: 82 }
    ],
    platforms: [
      // Main floor + 3 low bunker cover steps
      { x: 100, y: 470, w: 1400, h: 36 },
      { x: 200, y: 440, w: 180, h: 30 },
      { x: 690, y: 440, w: 220, h: 30 },
      { x: 1220, y: 440, w: 180, h: 30 },
      // Mid room ceilings (solid dark tunnels)
      { x: 170, y: 365, w: 250, h: 24 },
      { x: 580, y: 365, w: 440, h: 24 },
      { x: 1180, y: 365, w: 250, h: 24 },
      // Upper stealth walkways + central solid bunker block
      { x: 160, y: 290, w: 180, h: 18, type: "thin" },
      { x: 430, y: 290, w: 160, h: 18, type: "thin" },
      { x: 1010, y: 290, w: 160, h: 18, type: "thin" },
      { x: 1260, y: 290, w: 180, h: 18, type: "thin" },
      { x: 680, y: 280, w: 240, h: 18 },
      { x: 730, y: 220, w: 140, h: 60 },
      // Top catwalks
      { x: 320, y: 210, w: 220, h: 18, type: "thin" },
      { x: 1060, y: 210, w: 220, h: 18, type: "thin" }
    ],
    boxes: [
      { x: 475, y: 440 },
      { x: 1125, y: 440 }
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
      { x: 800, y: 390 }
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
  // 24. JAVELIN COLOSSEUM — Stepped bowl amphitheater with high side stands & elevation throws
  {
    id: "javelin_colosseum",
    name: "JAVELIN COLOSSEUM",
    theme: "desert",
    noDrops: true,
    defaultWeapon: "javelin",
    spawnPoints: [
      { x: 160, y: 300 },
      { x: 1440, y: 300 },
      { x: 580, y: 410 },
      { x: 1020, y: 410 }
    ],
    platforms: [
      // Bowl floor + central cover plinth (blocks instant t=0 horizontal javelin spawn-snipes)
      { x: 100, y: 470, w: 1400, h: 38 },
      { x: 740, y: 395, w: 120, h: 75 },
      // Stepped amphitheater stands (high outer -> mid inner)
      { x: 100, y: 370, w: 220, h: 100 },
      { x: 320, y: 420, w: 200, h: 50 },
      { x: 1080, y: 420, w: 200, h: 50 },
      { x: 1280, y: 370, w: 220, h: 100 },
      // Elevated thin decks for long-range javelin arcs
      { x: 340, y: 310, w: 220, h: 18, type: "thin" },
      { x: 1040, y: 310, w: 220, h: 18, type: "thin" },
      { x: 640, y: 335, w: 320, h: 18, type: "thin" },
      { x: 680, y: 230, w: 240, h: 18, type: "thin" }
    ],
    boxes: [
      { x: 420, y: 390 },
      { x: 1180, y: 390 }
    ],
    decors: [
      { type: "rock", x: 660, y: 470, w: 60, h: 48 },
      { type: "rock", x: 940, y: 470, w: 60, h: 48 }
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
  // 27. HIGH NOON — Twin 3-story Western Saloon buildings facing an open dusty showdown street
  {
    id: "high_noon",
    name: "HIGH NOON",
    theme: "desert",
    noDrops: true,
    defaultWeapon: "pistol",
    spawnPoints: [
      { x: 240, y: 410 },
      { x: 1360, y: 410 },
      { x: 240, y: 205 },
      { x: 1360, y: 205 }
    ],
    platforms: [
      // Open main showdown street
      { x: 80, y: 470, w: 1440, h: 38 },
      // Left 3-story Saloon (generous headroom + thin jump-through decks + street awning)
      { x: 100, y: 365, w: 320, h: 20, type: "thin" },
      { x: 130, y: 265, w: 230, h: 18, type: "thin" },
      { x: 160, y: 170, w: 180, h: 18, type: "thin" },
      { x: 450, y: 315, w: 120, h: 18, type: "thin" },
      // Right 3-story Saloon (mirror)
      { x: 1180, y: 365, w: 320, h: 20, type: "thin" },
      { x: 1240, y: 265, w: 230, h: 18, type: "thin" },
      { x: 1260, y: 170, w: 180, h: 18, type: "thin" },
      { x: 1030, y: 315, w: 120, h: 18, type: "thin" }
    ],
    boxes: [
      { x: 360, y: 440 },
      { x: 1240, y: 440 },
      { x: 200, y: 335 },
      { x: 1400, y: 335 }
    ],
    decors: [
      { type: "rock", x: 520, y: 470, w: 70, h: 60 },
      { type: "rock", x: 1080, y: 470, w: 70, h: 60 }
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
      { x: 650, y: 420 },
      { x: 710, y: 420 },
      { x: 770, y: 420 },
      { x: 830, y: 420 },
      { x: 890, y: 420 },
      { x: 950, y: 420 },
      { x: 680, y: 365 },
      { x: 740, y: 365 },
      { x: 800, y: 365 },
      { x: 860, y: 365 },
      { x: 920, y: 365 },
      { x: 710, y: 310 },
      { x: 770, y: 310 },
      { x: 830, y: 310 },
      { x: 890, y: 310 },
      { x: 770, y: 255 },
      { x: 830, y: 255 }
    ]
  },
  // 30. CRATE RAIN — Tall central plateau flanked by twin conveyor pits & side platforms!
  {
    id: "crate_rain",
    name: "CRATE RAIN",
    theme: "military",
    mutator: "crate_rain",
    spawnPoints: [
      { x: 220, y: 320 },
      { x: 1380, y: 320 },
      { x: 640, y: 290 },
      { x: 960, y: 290 }
    ],
    platforms: [
      // Outer solid ledges
      { x: 100, y: 430, w: 320, h: 78 },
      { x: 1180, y: 430, w: 320, h: 78 },
      // Twin recessed conveyor belts feeding fallen crates toward center/sides
      { x: 420, y: 478, w: 160, h: 30, type: "conveyor", beltSpeed: -2.0 },
      { x: 1020, y: 478, w: 160, h: 30, type: "conveyor", beltSpeed: 2.0 },
      // Tall central plateau
      { x: 580, y: 370, w: 440, h: 138 },
      // Thin overhangs above side ledges & central plateau
      { x: 140, y: 345, w: 220, h: 18, type: "thin" },
      { x: 1240, y: 345, w: 220, h: 18, type: "thin" },
      { x: 660, y: 265, w: 280, h: 18, type: "thin" }
    ],
    boxes: [
      { x: 310, y: 400 },
      { x: 1290, y: 400 },
      { x: 700, y: 340 },
      { x: 900, y: 340 }
    ]
  },
  // 31. GHOST FOREST — Giant central tree trunk, layered canopy branches & hidden floor spikes!
  {
    id: "ghost_forest",
    name: "GHOST FOREST",
    theme: "nature",
    mutator: "ghost_forest",
    spawnPoints: [
      { x: 200, y: 390 },
      { x: 1400, y: 390 },
      { x: 220, y: 210 },
      { x: 1380, y: 210 }
    ],
    platforms: [
      // Forest floor + giant central tree trunk
      { x: 100, y: 470, w: 1400, h: 40 },
      { x: 690, y: 365, w: 220, h: 105 },
      // Layered canopy branches (lower -> mid -> upper -> crown)
      { x: 160, y: 365, w: 220, h: 18, type: "thin" },
      { x: 1220, y: 365, w: 220, h: 18, type: "thin" },
      { x: 420, y: 310, w: 230, h: 18, type: "thin" },
      { x: 950, y: 310, w: 230, h: 18, type: "thin" },
      { x: 140, y: 265, w: 180, h: 18, type: "thin" },
      { x: 1280, y: 265, w: 180, h: 18, type: "thin" },
      { x: 650, y: 210, w: 300, h: 18, type: "thin" }
    ],
    boxes: [
      { x: 540, y: 280 },
      { x: 1060, y: 280 }
    ],
    decors: [
      { type: "tree", x: 180, y: 470, w: 100, h: 100 },
      { type: "tree", x: 540, y: 470, w: 95, h: 95 },
      { type: "tree", x: 1060, y: 470, w: 95, h: 95 },
      { type: "tree", x: 1420, y: 470, w: 100, h: 100 },
      { type: "bush", x: 340, y: 470, w: 80, h: 70 },
      { type: "bush", x: 1260, y: 470, w: 80, h: 70 }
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
  // 35. SUDDEN DEATH: 1 HP — Peek-and-shoot low solid cover blocks & short sightlines!
  {
    id: "one_hp_duel",
    name: "1 HP SUDDEN DEATH",
    theme: "dark",
    mutator: "one_hp",
    noDrops: true,
    spawnPoints: [
      { x: 180, y: 390 },
      { x: 1420, y: 390 },
      { x: 380, y: 240 },
      { x: 1220, y: 240 }
    ],
    platforms: [
      // Main floor + 4 chunky peek-and-shoot cover blocks
      { x: 100, y: 470, w: 1400, h: 36 },
      { x: 240, y: 410, w: 180, h: 60 },
      { x: 540, y: 410, w: 170, h: 60 },
      { x: 890, y: 410, w: 170, h: 60 },
      { x: 1180, y: 410, w: 180, h: 60 },
      // Mid solid balconies with cover blocks on top
      { x: 150, y: 335, w: 230, h: 20 },
      { x: 195, y: 280, w: 130, h: 55 },
      { x: 1220, y: 335, w: 230, h: 20 },
      { x: 1275, y: 280, w: 130, h: 55 },
      { x: 660, y: 335, w: 280, h: 20 },
      { x: 730, y: 280, w: 140, h: 55 },
      // Upper thin flanks & crown
      { x: 430, y: 245, w: 200, h: 18, type: "thin" },
      { x: 970, y: 245, w: 200, h: 18, type: "thin" },
      { x: 690, y: 170, w: 220, h: 18, type: "thin" }
    ],
    decors: [
      { type: "rock", x: 700, y: 470, w: 65, h: 55 },
      { type: "rock", x: 900, y: 470, w: 65, h: 55 }
    ]
  },
  // 36. GLITCH LAB — Conveyor belts + bounce pads + inverted controls chaos!
  {
    id: "glitch_lab",
    name: "GLITCH LAB",
    theme: "neon",
    mutator: "glitch_lab",
    spawnPoints: [
      { x: 200, y: 390 },
      { x: 1400, y: 390 },
      { x: 220, y: 185 },
      { x: 1380, y: 185 }
    ],
    decors: [
      { type: "street_lamp", x: 150, y: 470, w: 34, h: 92 },
      { type: "street_lamp", x: 1450, y: 470, w: 34, h: 92 }
    ],
    platforms: [
      // Outer floors + twin opposing floor conveyors + center bridge
      { x: 100, y: 470, w: 260, h: 36 },
      { x: 360, y: 470, w: 300, h: 36, type: "conveyor", beltSpeed: 2.2 },
      { x: 660, y: 470, w: 280, h: 36 },
      { x: 940, y: 470, w: 300, h: 36, type: "conveyor", beltSpeed: -2.2 },
      { x: 1240, y: 470, w: 260, h: 36 },
      // Mid conveyor shelves
      { x: 300, y: 350, w: 280, h: 22, type: "conveyor", beltSpeed: -2.0 },
      { x: 1020, y: 350, w: 280, h: 22, type: "conveyor", beltSpeed: 2.0 },
      // Outer & center thin decks
      { x: 140, y: 245, w: 180, h: 18, type: "thin" },
      { x: 1280, y: 245, w: 180, h: 18, type: "thin" },
      { x: 660, y: 285, w: 280, h: 18, type: "thin" },
      // Top conveyor deck
      { x: 630, y: 175, w: 340, h: 22, type: "conveyor", beltSpeed: 2.0 }
    ],
    boxes: [
      { x: 800, y: 440 }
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
  // 40. THUNDER DOME — Breakable glass roofs shelter you from lightning until they shatter!
  {
    id: "thunder_dome",
    name: "THUNDER DOME",
    theme: "urban",
    mutator: "thunder_dome",
    spawnPoints: [
      { x: 200, y: 390 },
      { x: 1400, y: 390 },
      { x: 300, y: 280 },
      { x: 1300, y: 280 }
    ],
    decors: [
      { type: "antenna", x: 140, y: 470, w: 28, h: 74 },
      { type: "antenna", x: 1460, y: 470, w: 28, h: 74 }
    ],
    platforms: [
      { x: 100, y: 470, w: 1400, h: 38 },
      // Tier 1 glass shelters
      { x: 150, y: 355, w: 320, h: 20, type: "glass", breakable: true, hp: 50 },
      { x: 650, y: 355, w: 300, h: 20, type: "glass", breakable: true, hp: 50 },
      { x: 1130, y: 355, w: 320, h: 20, type: "glass", breakable: true, hp: 50 },
      // Tier 2 glass roofs
      { x: 340, y: 260, w: 260, h: 20, type: "glass", breakable: true, hp: 45 },
      { x: 740, y: 260, w: 120, h: 20, type: "glass", breakable: true, hp: 45 },
      { x: 1000, y: 260, w: 260, h: 20, type: "glass", breakable: true, hp: 45 },
      // Top glass canopy
      { x: 610, y: 165, w: 380, h: 20, type: "glass", breakable: true, hp: 40 }
    ],
    boxes: [
      { x: 520, y: 440 },
      { x: 1080, y: 440 },
      { x: 800, y: 325 }
    ]
  },
  // 41. WIND CANYON — Cliff gaps + canyon rock windbreak pockets + tiered decks!
  {
    id: "wind_canyon",
    name: "WIND CANYON",
    theme: "desert",
    mutator: "wind_canyon",
    spawnPoints: [
      { x: 285, y: 390 },
      { x: 1315, y: 390 },
      { x: 480, y: 220 },
      { x: 1120, y: 220 }
    ],
    platforms: [
      // 3 canyon floor slabs with wind-cliff gaps between them
      { x: 180, y: 470, w: 320, h: 38 },
      { x: 560, y: 470, w: 480, h: 38 },
      { x: 1100, y: 470, w: 320, h: 38 },
      // Rock windbreak pockets on floor
      { x: 350, y: 405, w: 140, h: 65 },
      { x: 710, y: 405, w: 180, h: 65 },
      { x: 1110, y: 405, w: 140, h: 65 },
      // Mid thin ledges + central shelter block
      { x: 210, y: 345, w: 180, h: 18, type: "thin" },
      { x: 1210, y: 345, w: 180, h: 18, type: "thin" },
      { x: 640, y: 310, w: 320, h: 20 },
      { x: 730, y: 260, w: 140, h: 50 },
      // Upper thin decks
      { x: 420, y: 270, w: 200, h: 18, type: "thin" },
      { x: 980, y: 270, w: 200, h: 18, type: "thin" },
      { x: 680, y: 185, w: 240, h: 18, type: "thin" }
    ],
    boxes: [
      { x: 615, y: 440 },
      { x: 985, y: 440 }
    ],
    decors: [
      { type: "rock", x: 215, y: 470, w: 58, h: 48 },
      { type: "rock", x: 1385, y: 470, w: 58, h: 48 }
    ]
  },
  // 42. GRAVITY PULSE — Deep vertical well: low-G opens sky decks, heavy-G pulls you into the pit!
  {
    id: "gravity_pulse",
    name: "GRAVITY PULSE",
    theme: "space",
    mutator: "gravity_pulse",
    spawnPoints: [
      { x: 195, y: 285 },
      { x: 1405, y: 285 },
      { x: 455, y: 240 },
      { x: 1145, y: 240 }
    ],
    platforms: [
      // Deep well floor + center bounce pad
      { x: 100, y: 470, w: 1400, h: 36 },
      { x: 740, y: 452, w: 120, h: 18, type: "bounce" },
      // Stepped well walls (high outer -> mid inner)
      { x: 100, y: 345, w: 190, h: 125 },
      { x: 290, y: 405, w: 140, h: 65 },
      { x: 1170, y: 405, w: 140, h: 65 },
      { x: 1310, y: 345, w: 190, h: 125 },
      // High floating decks (easily reached on Low-G pulse!)
      { x: 110, y: 265, w: 170, h: 18, type: "thin" },
      { x: 1320, y: 265, w: 170, h: 18, type: "thin" },
      { x: 370, y: 300, w: 170, h: 18, type: "thin" },
      { x: 1060, y: 300, w: 170, h: 18, type: "thin" },
      { x: 690, y: 290, w: 220, h: 18, type: "thin" },
      { x: 610, y: 155, w: 380, h: 18, type: "thin" }
    ],
    boxes: [
      { x: 640, y: 440 },
      { x: 960, y: 440 },
      { x: 800, y: 125 }
    ]
  },
  // 43. KING'S CROWN — Stepped central pyramid leading up to the Golden Crown Throne!
  {
    id: "kings_crown",
    name: "KING'S CROWN",
    theme: "sky",
    mutator: "kings_crown",
    spawnPoints: [
      { x: 200, y: 390 },
      { x: 1400, y: 390 },
      { x: 260, y: 280 },
      { x: 1340, y: 280 }
    ],
    decors: [
      { type: "broken_pillar", x: 150, y: 470, w: 38, h: 68 },
      { type: "lantern_post", x: 320, y: 470, w: 38, h: 82 },
      { type: "lantern_post", x: 1280, y: 470, w: 38, h: 82 },
      { type: "broken_pillar", x: 1450, y: 470, w: 38, h: 68 }
    ],
    platforms: [
      // Base floor + stepped central pyramid
      { x: 100, y: 470, w: 1400, h: 38 },
      { x: 520, y: 410, w: 560, h: 60 },
      { x: 640, y: 350, w: 320, h: 60 },
      // Twin side bounce pads
      { x: 330, y: 452, w: 90, h: 18, type: "bounce" },
      { x: 1180, y: 452, w: 90, h: 18, type: "bounce" },
      // 4-way climbing thin decks
      { x: 170, y: 375, w: 200, h: 18, type: "thin" },
      { x: 1230, y: 375, w: 200, h: 18, type: "thin" },
      { x: 380, y: 295, w: 180, h: 18, type: "thin" },
      { x: 1040, y: 295, w: 180, h: 18, type: "thin" },
      // The Golden Crown Throne!
      { x: 670, y: 245, w: 260, h: 22, _isCrown: true },
      // Top perch above the crown
      { x: 720, y: 155, w: 160, h: 18, type: "thin" }
    ],
    boxes: [
      { x: 575, y: 380 },
      { x: 1025, y: 380 }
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
      { x: 370, y: 430 },
      { x: 1230, y: 430 }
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
  },
  // 50. TNT TILT — Conveyors feed TNT crates directly into central pinball bumpers!
  {
    id: "tnt_tilt",
    name: "TNT TILT",
    theme: "industrial",
    spawnPoints: [
      { x: 115, y: 360 },
      { x: 1485, y: 360 },
      { x: 460, y: 180 },
      { x: 1140, y: 180 }
    ],
    decors: [
      { type: "street_lamp", x: 140, y: 450, w: 34, h: 92 },
      { type: "street_lamp", x: 1460, y: 450, w: 34, h: 92 }
    ],
    platforms: [
      // Outer safe ledges
      { x: 80, y: 450, w: 230, h: 36 },
      { x: 1290, y: 450, w: 230, h: 36 },
      // Twin inward conveyor belts feeding TNT into the bumpers
      { x: 310, y: 460, w: 380, h: 32, type: "conveyor", beltSpeed: 2.1 },
      { x: 910, y: 460, w: 380, h: 32, type: "conveyor", beltSpeed: -2.1 },
      // Central bumpers launching conveyors' TNT crates across the arena
      { x: 704, y: 422, w: 68, h: 68, r: 34, type: "bumper", power: 19, col: "#f97316" },
      { x: 828, y: 422, w: 68, h: 68, r: 34, type: "bumper", power: 19, col: "#f97316" },
      // Mid and upper catwalks
      { x: 360, y: 315, w: 280, h: 20, type: "thin" },
      { x: 960, y: 315, w: 280, h: 20, type: "thin" },
      { x: 640, y: 215, w: 320, h: 20, type: "thin" },
      // Side bounce pads
      { x: 215, y: 432, w: 80, h: 18, type: "bounce" },
      { x: 1305, y: 432, w: 80, h: 18, type: "bounce" }
    ],
    boxes: [
      { x: 380, y: 430, tnt: true },
      { x: 540, y: 430, tnt: true },
      { x: 1060, y: 430, tnt: true },
      { x: 1220, y: 430, tnt: true },
      { x: 800, y: 185, tnt: true }
    ]
  },
  // 51. ENDLESS WELL — Floor-to-ceiling static portals + rotating mid platforms for momentum loops!
  {
    id: "endless_well",
    name: "ENDLESS WELL",
    theme: "space",
    spawnPoints: [
      { x: 180, y: 370 },
      { x: 1420, y: 370 },
      { x: 220, y: 180 },
      { x: 1380, y: 180 }
    ],
    portals: [
      { a: { x: 500, y: 690, dir: "up" }, b: { x: 500, y: 90, dir: "down" } },
      { a: { x: 1100, y: 690, dir: "up" }, b: { x: 1100, y: 90, dir: "down" } }
    ],
    platforms: [
      // Left and right solid balconies
      { x: 90, y: 460, w: 280, h: 36 },
      { x: 1230, y: 460, w: 280, h: 36 },
      { x: 130, y: 265, w: 220, h: 20, type: "thin" },
      { x: 1250, y: 265, w: 220, h: 20, type: "thin" },
      // Central island + twin rotating bridges flanking the portal wells
      { x: 680, y: 440, w: 240, h: 32 },
      { x: 670, y: 250, w: 260, h: 20, type: "thin" },
      { x: 400, y: 360, w: 200, h: 20, type: "rotating", rotSpeed: 0.007 },
      { x: 1000, y: 360, w: 200, h: 20, type: "rotating", rotSpeed: -0.007 }
    ],
    boxes: [
      { x: 800, y: 410, tnt: true },
      { x: 325, y: 430 },
      { x: 1275, y: 430 }
    ]
  },
  // 52. GLASS APARTMENT — 4 breakable glass stories + TNT above slow rising lava; equal top-floor start!
  {
    id: "glass_apartment",
    name: "GLASS APARTMENT",
    theme: "volcano",
    hazard: "lava",
    lavaSpeed: 0.22,
    spawnPoints: [
      { x: 360, y: 150 },
      { x: 620, y: 150 },
      { x: 980, y: 150 },
      { x: 1240, y: 150 }
    ],
    platforms: [
      // Outer apartment walls (solid ledges on edges so players can clutch)
      { x: 140, y: 220, w: 120, h: 28 },
      { x: 1340, y: 220, w: 120, h: 28 },
      { x: 140, y: 470, w: 120, h: 28 },
      { x: 1340, y: 470, w: 120, h: 28 },
      // Floor 4 (top glass)
      { x: 290, y: 220, w: 320, h: 20, type: "glass", breakable: true, hp: 40 },
      { x: 640, y: 220, w: 320, h: 20, type: "glass", breakable: true, hp: 40 },
      { x: 990, y: 220, w: 320, h: 20, type: "glass", breakable: true, hp: 40 },
      // Floor 3
      { x: 290, y: 345, w: 320, h: 20, type: "glass", breakable: true, hp: 45 },
      { x: 640, y: 345, w: 320, h: 20, type: "glass", breakable: true, hp: 45 },
      { x: 990, y: 345, w: 320, h: 20, type: "glass", breakable: true, hp: 45 },
      // Floor 2
      { x: 290, y: 470, w: 320, h: 20, type: "glass", breakable: true, hp: 50 },
      { x: 640, y: 470, w: 320, h: 20, type: "glass", breakable: true, hp: 50 },
      { x: 990, y: 470, w: 320, h: 20, type: "glass", breakable: true, hp: 50 },
      // Floor 1 (bottom glass right above lava)
      { x: 340, y: 595, w: 280, h: 22, type: "glass", breakable: true, hp: 55 },
      { x: 660, y: 595, w: 280, h: 22, type: "glass", breakable: true, hp: 55 },
      { x: 980, y: 595, w: 280, h: 22, type: "glass", breakable: true, hp: 55 }
    ],
    fixedWeapons: [
      { type: "rocket", x: 800, y: 545 },
      { type: "awp", x: 480, y: 545 },
      { type: "hammer", x: 1120, y: 545 }
    ],
    boxes: [
      { x: 800, y: 190, tnt: true },
      { x: 450, y: 315, tnt: true },
      { x: 1150, y: 315, tnt: true },
      { x: 800, y: 440, tnt: true }
    ]
  },
  // 53. CLOCK TOWER — 3 symmetric counter-rotating clockwork gears + single central pinball bumper!
  {
    id: "clock_tower",
    name: "CLOCK TOWER",
    theme: "dungeon",
    spawnPoints: [
      { x: 175, y: 400 },
      { x: 1425, y: 400 },
      { x: 220, y: 190 },
      { x: 1380, y: 190 }
    ],
    platforms: [
      // Outer tower ledges
      { x: 90, y: 490, w: 260, h: 36 },
      { x: 1250, y: 490, w: 260, h: 36 },
      { x: 120, y: 280, w: 200, h: 20, type: "thin" },
      { x: 1280, y: 280, w: 200, h: 20, type: "thin" },
      // 3 symmetric counter-rotating gear platforms (left/right mirrored!)
      { x: 380, y: 390, w: 230, h: 22, type: "rotating", rotSpeed: 0.0075 },
      { x: 685, y: 260, w: 230, h: 22, type: "rotating", rotSpeed: -0.009 },
      { x: 990, y: 390, w: 230, h: 22, type: "rotating", rotSpeed: -0.0075 },
      // Single central pinball bumper below the main gear
      { x: 764, y: 470, w: 72, h: 72, r: 36, type: "bumper", power: 20, col: "#fbbf24" },
      // High bell platform
      { x: 690, y: 140, w: 220, h: 18, type: "thin" }
    ],
    boxes: [
      { x: 300, y: 460 },
      { x: 1300, y: 460 }
    ]
  }
];
// Dar takım haritaları: maps.js içindeki TEAM_STAGES yerine. Oyunda test edilmedi.
const TEAM_STAGES = [
  {
    "id": "team_fortress",
    "name": "SKY FORTRESS",
    "theme": "sky",
    "width": 3000,
    "height": 1200,
    "spawnPoints": [],
    "decors": [
      {
        "type": "grass_tuft",
        "x": 80,
        "y": 900,
        "w": 34,
        "h": 20
      },
      {
        "type": "grass_tuft",
        "x": 2920,
        "y": 900,
        "w": 34,
        "h": 20
      }
    ],
    "redSpawns": [
      {
        "x": 90,
        "y": 820
      },
      {
        "x": 220,
        "y": 820
      },
      {
        "x": 350,
        "y": 820
      },
      {
        "x": 180,
        "y": 680
      },
      {
        "x": 380,
        "y": 680
      }
    ],
    "blueSpawns": [
      {
        "x": 2910,
        "y": 820
      },
      {
        "x": 2780,
        "y": 820
      },
      {
        "x": 2650,
        "y": 820
      },
      {
        "x": 2820,
        "y": 680
      },
      {
        "x": 2620,
        "y": 680
      }
    ],
    "platforms": [
      {
        "x": 0,
        "y": 900,
        "w": 540,
        "h": 60
      },
      {
        "x": 2460,
        "y": 900,
        "w": 540,
        "h": 60
      },
      {
        "x": 1060,
        "y": 860,
        "w": 200,
        "h": 50
      },
      {
        "x": 1740,
        "y": 860,
        "w": 200,
        "h": 50
      },
      {
        "x": 660,
        "y": 780,
        "w": 300,
        "h": 50
      },
      {
        "x": 1360,
        "y": 780,
        "w": 280,
        "h": 100
      },
      {
        "x": 2040,
        "y": 780,
        "w": 300,
        "h": 50
      },
      {
        "x": 100,
        "y": 760,
        "w": 340,
        "h": 24,
        "type": "thin"
      },
      {
        "x": 2560,
        "y": 760,
        "w": 340,
        "h": 24,
        "type": "thin"
      },
      {
        "x": 1280,
        "y": 720,
        "w": 440,
        "h": 60
      },
      {
        "x": 700,
        "y": 690,
        "w": 220,
        "h": 90
      },
      {
        "x": 2080,
        "y": 690,
        "w": 220,
        "h": 90
      },
      {
        "x": 440,
        "y": 640,
        "w": 200,
        "h": 24,
        "type": "thin"
      },
      {
        "x": 900,
        "y": 640,
        "w": 200,
        "h": 24,
        "type": "thin"
      },
      {
        "x": 1900,
        "y": 640,
        "w": 200,
        "h": 24,
        "type": "thin"
      },
      {
        "x": 2360,
        "y": 640,
        "w": 200,
        "h": 24,
        "type": "thin"
      },
      {
        "x": 1390,
        "y": 600,
        "w": 220,
        "h": 120
      },
      {
        "x": 1320,
        "y": 480,
        "w": 360,
        "h": 24,
        "type": "thin"
      },
      {
        "x": 1080,
        "y": 470,
        "w": 220,
        "h": 22,
        "type": "rotating",
        "rotSpeed": 0.0065
      },
      {
        "x": 1700,
        "y": 470,
        "w": 220,
        "h": 22,
        "type": "rotating",
        "rotSpeed": -0.0065
      }
    ],
    "fixedWeapons": [
      {
        "x": 180,
        "y": 850,
        "type": "ak47"
      },
      {
        "x": 2820,
        "y": 850,
        "type": "ak47"
      },
      {
        "x": 440,
        "y": 850,
        "type": "shotgun"
      },
      {
        "x": 2560,
        "y": 850,
        "type": "shotgun"
      },
      {
        "x": 260,
        "y": 710,
        "type": "m4"
      },
      {
        "x": 2740,
        "y": 710,
        "type": "m4"
      },
      {
        "x": 540,
        "y": 590,
        "type": "bow"
      },
      {
        "x": 2460,
        "y": 590,
        "type": "bow"
      },
      {
        "x": 1000,
        "y": 590,
        "type": "harpoon"
      },
      {
        "x": 2000,
        "y": 590,
        "type": "harpoon"
      },
      {
        "x": 1330,
        "y": 670,
        "type": "hammer"
      },
      {
        "x": 1670,
        "y": 670,
        "type": "hammer"
      },
      {
        "x": 1130,
        "y": 810,
        "type": "grenade"
      },
      {
        "x": 1870,
        "y": 810,
        "type": "grenade"
      },
      {
        "x": 1500,
        "y": 430,
        "type": "awp"
      },
      {
        "x": 1500,
        "y": 550,
        "type": "rocket"
      }
    ],
    "boxes": [
      {
        "x": 655,
        "y": 730
      },
      {
        "x": 2345,
        "y": 730
      },
      {
        "x": 1180,
        "y": 810
      },
      {
        "x": 1820,
        "y": 810
      }
    ]
  },
  {
    "id": "team_citadel",
    "name": "GLACIER CITADEL",
    "theme": "ice",
    "width": 2600,
    "height": 1150,
    "spawnPoints": [],
    "decors": [
      {
        "type": "ice_crystal",
        "x": 70,
        "y": 900,
        "w": 46,
        "h": 60
      },
      {
        "type": "ice_crystal",
        "x": 2530,
        "y": 900,
        "w": 46,
        "h": 60
      }
    ],
    "redSpawns": [
      {
        "x": 150,
        "y": 820
      },
      {
        "x": 290,
        "y": 820
      },
      {
        "x": 430,
        "y": 820
      },
      {
        "x": 220,
        "y": 690
      },
      {
        "x": 420,
        "y": 690
      }
    ],
    "blueSpawns": [
      {
        "x": 2450,
        "y": 820
      },
      {
        "x": 2310,
        "y": 820
      },
      {
        "x": 2170,
        "y": 820
      },
      {
        "x": 2380,
        "y": 690
      },
      {
        "x": 2180,
        "y": 690
      }
    ],
    "platforms": [
      {
        "x": 0,
        "y": 900,
        "w": 720,
        "h": 50
      },
      {
        "x": 840,
        "y": 900,
        "w": 460,
        "h": 50,
        "type": "glass",
        "breakable": true,
        "hp": 120
      },
      {
        "x": 1300,
        "y": 900,
        "w": 460,
        "h": 50,
        "type": "glass",
        "breakable": true,
        "hp": 120
      },
      {
        "x": 1880,
        "y": 900,
        "w": 720,
        "h": 50
      },
      {
        "x": 920,
        "y": 800,
        "w": 760,
        "h": 100,
        "type": "glass",
        "breakable": true,
        "hp": 90
      },
      {
        "x": 120,
        "y": 770,
        "w": 420,
        "h": 24,
        "type": "thin"
      },
      {
        "x": 2060,
        "y": 770,
        "w": 420,
        "h": 24,
        "type": "thin"
      },
      {
        "x": 1060,
        "y": 700,
        "w": 480,
        "h": 100,
        "type": "glass",
        "breakable": true,
        "hp": 70
      },
      {
        "x": 660,
        "y": 660,
        "w": 240,
        "h": 24,
        "type": "thin"
      },
      {
        "x": 1700,
        "y": 660,
        "w": 240,
        "h": 24,
        "type": "thin"
      },
      {
        "x": 1180,
        "y": 600,
        "w": 240,
        "h": 100,
        "type": "glass",
        "breakable": true,
        "hp": 50
      },
      {
        "x": 320,
        "y": 540,
        "w": 220,
        "h": 90,
        "type": "glass",
        "breakable": true,
        "hp": 60
      },
      {
        "x": 2060,
        "y": 540,
        "w": 220,
        "h": 90,
        "type": "glass",
        "breakable": true,
        "hp": 60
      }
    ],
    "fixedWeapons": [
      {
        "x": 230,
        "y": 850,
        "type": "ak47"
      },
      {
        "x": 2370,
        "y": 850,
        "type": "ak47"
      },
      {
        "x": 520,
        "y": 850,
        "type": "shotgun"
      },
      {
        "x": 2080,
        "y": 850,
        "type": "shotgun"
      },
      {
        "x": 220,
        "y": 720,
        "type": "m4"
      },
      {
        "x": 2380,
        "y": 720,
        "type": "m4"
      },
      {
        "x": 760,
        "y": 610,
        "type": "harpoon"
      },
      {
        "x": 1840,
        "y": 610,
        "type": "harpoon"
      },
      {
        "x": 1000,
        "y": 750,
        "type": "freeze"
      },
      {
        "x": 1600,
        "y": 750,
        "type": "freeze"
      },
      {
        "x": 1300,
        "y": 550,
        "type": "awp"
      }
    ],
    "boxes": [
      {
        "x": 620,
        "y": 850
      },
      {
        "x": 1980,
        "y": 850
      },
      {
        "x": 990,
        "y": 750
      },
      {
        "x": 1610,
        "y": 750
      }
    ]
  },
  {
    "id": "team_battleground",
    "name": "VOLCANO FOUNDRY",
    "theme": "volcano",
    "width": 2600,
    "height": 1150,
    "spawnPoints": [],
    "decors": [
      {
        "type": "charred_pillar",
        "x": 60,
        "y": 900,
        "w": 34,
        "h": 68
      },
      {
        "type": "charred_pillar",
        "x": 2540,
        "y": 900,
        "w": 34,
        "h": 68
      }
    ],
    "redSpawns": [
      {
        "x": 100,
        "y": 820
      },
      {
        "x": 240,
        "y": 820
      },
      {
        "x": 380,
        "y": 820
      },
      {
        "x": 260,
        "y": 610
      },
      {
        "x": 420,
        "y": 680
      }
    ],
    "blueSpawns": [
      {
        "x": 2500,
        "y": 820
      },
      {
        "x": 2360,
        "y": 820
      },
      {
        "x": 2220,
        "y": 820
      },
      {
        "x": 2310,
        "y": 610
      },
      {
        "x": 2140,
        "y": 680
      }
    ],
    "platforms": [
      {
        "x": 660,
        "y": 940,
        "w": 360,
        "h": 30,
        "type": "conveyor",
        "beltSpeed": 1.4
      },
      {
        "x": 1580,
        "y": 940,
        "w": 360,
        "h": 30,
        "type": "conveyor",
        "beltSpeed": -1.4
      },
      {
        "x": 0,
        "y": 900,
        "w": 560,
        "h": 250
      },
      {
        "x": 2040,
        "y": 900,
        "w": 560,
        "h": 250
      },
      {
        "x": 1140,
        "y": 810,
        "w": 320,
        "h": 160
      },
      {
        "x": 600,
        "y": 800,
        "w": 260,
        "h": 30
      },
      {
        "x": 1740,
        "y": 800,
        "w": 260,
        "h": 30
      },
      {
        "x": 100,
        "y": 760,
        "w": 380,
        "h": 24
      },
      {
        "x": 2120,
        "y": 760,
        "w": 380,
        "h": 24
      },
      {
        "x": 660,
        "y": 710,
        "w": 200,
        "h": 90
      },
      {
        "x": 1740,
        "y": 710,
        "w": 200,
        "h": 90
      },
      {
        "x": 180,
        "y": 670,
        "w": 220,
        "h": 90
      },
      {
        "x": 960,
        "y": 670,
        "w": 220,
        "h": 24,
        "type": "thin"
      },
      {
        "x": 1420,
        "y": 670,
        "w": 220,
        "h": 24,
        "type": "thin"
      },
      {
        "x": 2200,
        "y": 670,
        "w": 220,
        "h": 90
      },
      {
        "x": 1180,
        "y": 630,
        "w": 240,
        "h": 180
      },
      {
        "x": 1090,
        "y": 500,
        "w": 420,
        "h": 24,
        "type": "thin"
      }
    ],
    "fixedWeapons": [
      {
        "x": 230,
        "y": 850,
        "type": "ak47"
      },
      {
        "x": 2370,
        "y": 850,
        "type": "ak47"
      },
      {
        "x": 460,
        "y": 850,
        "type": "shotgun"
      },
      {
        "x": 2140,
        "y": 850,
        "type": "shotgun"
      },
      {
        "x": 440,
        "y": 710,
        "type": "m4"
      },
      {
        "x": 2160,
        "y": 710,
        "type": "m4"
      },
      {
        "x": 990,
        "y": 620,
        "type": "hammer"
      },
      {
        "x": 1610,
        "y": 620,
        "type": "hammer"
      },
      {
        "x": 900,
        "y": 890,
        "type": "grenade"
      },
      {
        "x": 1700,
        "y": 890,
        "type": "grenade"
      },
      {
        "x": 1300,
        "y": 450,
        "type": "awp"
      },
      {
        "x": 1300,
        "y": 580,
        "type": "rocket"
      }
    ],
    "boxes": [
      {
        "x": 760,
        "y": 660,
        "tnt": true
      },
      {
        "x": 1840,
        "y": 660,
        "tnt": true
      },
      {
        "x": 1085,
        "y": 620,
        "tnt": true
      },
      {
        "x": 1515,
        "y": 620,
        "tnt": true
      }
    ]
  },
  {
    "id": "team_neon",
    "name": "NEON METROPOLIS",
    "theme": "neon",
    "width": 3000,
    "height": 1150,
    "spawnPoints": [],
    "portals": [
      { "a": { "x": 430, "y": 710, "dir": "right" }, "b": { "x": 1000, "y": 620, "dir": "up" } },
      { "a": { "x": 2570, "y": 710, "dir": "left" }, "b": { "x": 2000, "y": 620, "dir": "up" } }
    ],
    "decors": [
      {
        "type": "street_lamp",
        "x": 40,
        "y": 760,
        "w": 36,
        "h": 100
      },
      {
        "type": "street_lamp",
        "x": 2960,
        "y": 760,
        "w": 36,
        "h": 100
      }
    ],
    "redSpawns": [
      {
        "x": 90,
        "y": 680
      },
      {
        "x": 210,
        "y": 680
      },
      {
        "x": 330,
        "y": 680
      },
      {
        "x": 240,
        "y": 550
      },
      {
        "x": 380,
        "y": 680
      }
    ],
    "blueSpawns": [
      {
        "x": 2910,
        "y": 680
      },
      {
        "x": 2790,
        "y": 680
      },
      {
        "x": 2670,
        "y": 680
      },
      {
        "x": 2760,
        "y": 550
      },
      {
        "x": 2620,
        "y": 680
      }
    ],
    "platforms": [
      {
        "x": 1200,
        "y": 980,
        "w": 600,
        "h": 170
      },
      {
        "x": 480,
        "y": 890,
        "w": 360,
        "h": 260
      },
      {
        "x": 1160,
        "y": 890,
        "w": 140,
        "h": 260
      },
      {
        "x": 1700,
        "y": 890,
        "w": 140,
        "h": 260
      },
      {
        "x": 2160,
        "y": 890,
        "w": 360,
        "h": 260
      },
      {
        "x": 1360,
        "y": 880,
        "w": 280,
        "h": 100
      },
      {
        "x": 0,
        "y": 760,
        "w": 480,
        "h": 390
      },
      {
        "x": 840,
        "y": 760,
        "w": 320,
        "h": 390
      },
      {
        "x": 1840,
        "y": 760,
        "w": 320,
        "h": 390
      },
      {
        "x": 2520,
        "y": 760,
        "w": 480,
        "h": 390
      },
      {
        "x": 1240,
        "y": 730,
        "w": 520,
        "h": 60
      },
      {
        "x": 880,
        "y": 670,
        "w": 240,
        "h": 90
      },
      {
        "x": 1880,
        "y": 670,
        "w": 240,
        "h": 90
      },
      {
        "x": 610,
        "y": 555,
        "w": 72,
        "h": 72,
        "type": "bumper",
        "r": 36,
        "power": 17
      },
      {
        "x": 2318,
        "y": 555,
        "w": 72,
        "h": 72,
        "type": "bumper",
        "r": 36,
        "power": 17
      },
      {
        "x": 180,
        "y": 630,
        "w": 240,
        "h": 24,
        "type": "thin"
      },
      {
        "x": 2580,
        "y": 630,
        "w": 240,
        "h": 24,
        "type": "thin"
      },
      {
        "x": 1380,
        "y": 590,
        "w": 240,
        "h": 140
      },
      {
        "x": 1000,
        "y": 540,
        "w": 260,
        "h": 24,
        "type": "thin"
      },
      {
        "x": 1740,
        "y": 540,
        "w": 260,
        "h": 24,
        "type": "thin"
      },
      {
        "x": 1320,
        "y": 500,
        "w": 360,
        "h": 24,
        "type": "thin"
      }
    ],
    "fixedWeapons": [
      {
        "x": 160,
        "y": 710,
        "type": "ak47"
      },
      {
        "x": 2840,
        "y": 710,
        "type": "ak47"
      },
      {
        "x": 440,
        "y": 710,
        "type": "shotgun"
      },
      {
        "x": 2560,
        "y": 710,
        "type": "shotgun"
      },
      {
        "x": 280,
        "y": 580,
        "type": "m4"
      },
      {
        "x": 2720,
        "y": 580,
        "type": "m4"
      },
      {
        "x": 600,
        "y": 840,
        "type": "sword"
      },
      {
        "x": 2400,
        "y": 840,
        "type": "sword"
      },
      {
        "x": 1230,
        "y": 840,
        "type": "grenade"
      },
      {
        "x": 1770,
        "y": 840,
        "type": "grenade"
      },
      {
        "x": 1040,
        "y": 490,
        "type": "harpoon"
      },
      {
        "x": 1960,
        "y": 490,
        "type": "harpoon"
      },
      {
        "x": 1500,
        "y": 450,
        "type": "awp"
      },
      {
        "x": 1500,
        "y": 540,
        "type": "lightning_staff"
      }
    ],
    "boxes": [
      {
        "x": 620,
        "y": 840
      },
      {
        "x": 2380,
        "y": 840
      },
      {
        "x": 1000,
        "y": 620
      },
      {
        "x": 2000,
        "y": 620
      },
      {
        "x": 1330,
        "y": 930,
        "tnt": true
      },
      {
        "x": 1670,
        "y": 930,
        "tnt": true
      },
      {
        "x": 1500,
        "y": 830,
        "tnt": true,
        "drop": "rocket"
      }
    ]
  },
  {
    "id": "team_bastion",
    "name": "IRON BASTION",
    "theme": "dungeon",
    "width": 3400,
    "height": 1200,
    "spawnPoints": [],
    "decors": [
      {
        "type": "broken_pillar",
        "x": 60,
        "y": 960,
        "w": 40,
        "h": 72
      },
      {
        "type": "broken_pillar",
        "x": 3340,
        "y": 960,
        "w": 40,
        "h": 72
      }
    ],
    "redSpawns": [
      {
        "x": 100,
        "y": 880
      },
      {
        "x": 220,
        "y": 880
      },
      {
        "x": 320,
        "y": 880
      },
      {
        "x": 240,
        "y": 640
      },
      {
        "x": 420,
        "y": 640
      }
    ],
    "blueSpawns": [
      {
        "x": 3300,
        "y": 880
      },
      {
        "x": 3180,
        "y": 880
      },
      {
        "x": 3080,
        "y": 880
      },
      {
        "x": 3160,
        "y": 640
      },
      {
        "x": 2980,
        "y": 640
      }
    ],
    "platforms": [
      {
        "x": 0,
        "y": 960,
        "w": 1080,
        "h": 240
      },
      {
        "x": 1080,
        "y": 960,
        "w": 620,
        "h": 60
      },
      {
        "x": 1700,
        "y": 960,
        "w": 620,
        "h": 60
      },
      {
        "x": 2320,
        "y": 960,
        "w": 1080,
        "h": 240
      },
      {
        "x": 380,
        "y": 860,
        "w": 240,
        "h": 100
      },
      {
        "x": 1300,
        "y": 860,
        "w": 220,
        "h": 100
      },
      {
        "x": 1580,
        "y": 860,
        "w": 240,
        "h": 100
      },
      {
        "x": 1880,
        "y": 860,
        "w": 220,
        "h": 100
      },
      {
        "x": 2780,
        "y": 860,
        "w": 240,
        "h": 100
      },
      {
        "x": 660,
        "y": 830,
        "w": 260,
        "h": 24
      },
      {
        "x": 2480,
        "y": 830,
        "w": 260,
        "h": 24
      },
      {
        "x": 700,
        "y": 740,
        "w": 200,
        "h": 90
      },
      {
        "x": 2500,
        "y": 740,
        "w": 200,
        "h": 90
      },
      {
        "x": 180,
        "y": 720,
        "w": 300,
        "h": 24,
        "type": "thin"
      },
      {
        "x": 2920,
        "y": 720,
        "w": 300,
        "h": 24,
        "type": "thin"
      },
      {
        "x": 905,
        "y": 720,
        "w": 150,
        "h": 24,
        "type": "thin"
      },
      {
        "x": 2345,
        "y": 720,
        "w": 150,
        "h": 24,
        "type": "thin"
      },
      {
        "x": 1060,
        "y": 660,
        "w": 640,
        "h": 40
      },
      {
        "x": 1700,
        "y": 660,
        "w": 640,
        "h": 40
      },
      {
        "x": 620,
        "y": 590,
        "w": 300,
        "h": 24
      },
      {
        "x": 2480,
        "y": 590,
        "w": 300,
        "h": 24
      },
      {
        "x": 1200,
        "y": 570,
        "w": 220,
        "h": 90
      },
      {
        "x": 1980,
        "y": 570,
        "w": 220,
        "h": 90
      },
      {
        "x": 1480,
        "y": 520,
        "w": 440,
        "h": 24,
        "type": "thin"
      },
      {
        "x": 660,
        "y": 500,
        "w": 220,
        "h": 90
      },
      {
        "x": 2520,
        "y": 500,
        "w": 220,
        "h": 90
      }
    ],
    "fixedWeapons": [
      {
        "x": 220,
        "y": 910,
        "type": "ak47"
      },
      {
        "x": 3180,
        "y": 910,
        "type": "ak47"
      },
      {
        "x": 700,
        "y": 910,
        "type": "shotgun"
      },
      {
        "x": 2700,
        "y": 910,
        "type": "shotgun"
      },
      {
        "x": 300,
        "y": 670,
        "type": "m4"
      },
      {
        "x": 3100,
        "y": 670,
        "type": "m4"
      },
      {
        "x": 780,
        "y": 450,
        "type": "bow"
      },
      {
        "x": 2620,
        "y": 450,
        "type": "bow"
      },
      {
        "x": 1120,
        "y": 610,
        "type": "harpoon"
      },
      {
        "x": 2280,
        "y": 610,
        "type": "harpoon"
      },
      {
        "x": 1220,
        "y": 910,
        "type": "sword"
      },
      {
        "x": 2180,
        "y": 910,
        "type": "sword"
      },
      {
        "x": 1700,
        "y": 470,
        "type": "awp"
      },
      {
        "x": 1700,
        "y": 610,
        "type": "hammer"
      },
      {
        "x": 1700,
        "y": 810,
        "type": "rocket"
      }
    ],
    "boxes": [
      {
        "x": 900,
        "y": 910
      },
      {
        "x": 2500,
        "y": 910
      },
      {
        "x": 1160,
        "y": 910
      },
      {
        "x": 2240,
        "y": 910
      },
      {
        "x": 1610,
        "y": 810,
        "tnt": true
      },
      {
        "x": 1790,
        "y": 810,
        "tnt": true
      }
    ]
  },
  {
    "id": "team_colossus",
    "name": "COLOSSUS ARENA",
    "theme": "military",
    "width": 3400,
    "height": 1200,
    "spawnPoints": [],
    "decors": [
      {
        "type": "antenna",
        "x": 50,
        "y": 700,
        "w": 30,
        "h": 84
      },
      {
        "type": "antenna",
        "x": 3350,
        "y": 700,
        "w": 30,
        "h": 84
      }
    ],
    "redSpawns": [
      {
        "x": 90,
        "y": 620
      },
      {
        "x": 210,
        "y": 620
      },
      {
        "x": 330,
        "y": 620
      },
      {
        "x": 220,
        "y": 490
      },
      {
        "x": 400,
        "y": 620
      }
    ],
    "blueSpawns": [
      {
        "x": 3310,
        "y": 620
      },
      {
        "x": 3190,
        "y": 620
      },
      {
        "x": 3070,
        "y": 620
      },
      {
        "x": 3180,
        "y": 490
      },
      {
        "x": 3000,
        "y": 620
      }
    ],
    "platforms": [
      {
        "x": 1160,
        "y": 1000,
        "w": 540,
        "h": 200
      },
      {
        "x": 1700,
        "y": 1000,
        "w": 540,
        "h": 200
      },
      {
        "x": 1300,
        "y": 980,
        "w": 96,
        "h": 20,
        "type": "bounce"
      },
      {
        "x": 2004,
        "y": 980,
        "w": 96,
        "h": 20,
        "type": "bounce"
      },
      {
        "x": 820,
        "y": 900,
        "w": 340,
        "h": 300
      },
      {
        "x": 1550,
        "y": 900,
        "w": 300,
        "h": 100
      },
      {
        "x": 2240,
        "y": 900,
        "w": 340,
        "h": 300
      },
      {
        "x": 520,
        "y": 800,
        "w": 300,
        "h": 400
      },
      {
        "x": 880,
        "y": 800,
        "w": 200,
        "h": 100
      },
      {
        "x": 2320,
        "y": 800,
        "w": 200,
        "h": 100
      },
      {
        "x": 2580,
        "y": 800,
        "w": 300,
        "h": 400
      },
      {
        "x": 1060,
        "y": 760,
        "w": 240,
        "h": 24,
        "type": "thin"
      },
      {
        "x": 2100,
        "y": 760,
        "w": 240,
        "h": 24,
        "type": "thin"
      },
      {
        "x": 0,
        "y": 700,
        "w": 520,
        "h": 500
      },
      {
        "x": 2880,
        "y": 700,
        "w": 520,
        "h": 500
      },
      {
        "x": 1440,
        "y": 640,
        "w": 520,
        "h": 140
      },
      {
        "x": 640,
        "y": 600,
        "w": 240,
        "h": 24,
        "type": "thin"
      },
      {
        "x": 2520,
        "y": 600,
        "w": 240,
        "h": 24,
        "type": "thin"
      },
      {
        "x": 180,
        "y": 570,
        "w": 260,
        "h": 24,
        "type": "thin"
      },
      {
        "x": 2960,
        "y": 570,
        "w": 260,
        "h": 24,
        "type": "thin"
      },
      {
        "x": 1590,
        "y": 550,
        "w": 220,
        "h": 90
      },
      {
        "x": 1490,
        "y": 420,
        "w": 420,
        "h": 24,
        "type": "thin"
      }
    ],
    "fixedWeapons": [
      {
        "x": 150,
        "y": 650,
        "type": "ak47"
      },
      {
        "x": 3250,
        "y": 650,
        "type": "ak47"
      },
      {
        "x": 460,
        "y": 650,
        "type": "shotgun"
      },
      {
        "x": 2940,
        "y": 650,
        "type": "shotgun"
      },
      {
        "x": 280,
        "y": 520,
        "type": "m4"
      },
      {
        "x": 3120,
        "y": 520,
        "type": "m4"
      },
      {
        "x": 660,
        "y": 750,
        "type": "bow"
      },
      {
        "x": 2740,
        "y": 750,
        "type": "bow"
      },
      {
        "x": 780,
        "y": 550,
        "type": "harpoon"
      },
      {
        "x": 2620,
        "y": 550,
        "type": "harpoon"
      },
      {
        "x": 1300,
        "y": 950,
        "type": "sword"
      },
      {
        "x": 2100,
        "y": 950,
        "type": "sword"
      },
      {
        "x": 1700,
        "y": 370,
        "type": "awp"
      },
      {
        "x": 1700,
        "y": 850,
        "type": "rocket"
      }
    ],
    "boxes": [
      {
        "x": 600,
        "y": 750
      },
      {
        "x": 2800,
        "y": 750
      },
      {
        "x": 1260,
        "y": 950
      },
      {
        "x": 2140,
        "y": 950
      },
      {
        "x": 1470,
        "y": 590
      },
      {
        "x": 1930,
        "y": 590
      }
    ]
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
