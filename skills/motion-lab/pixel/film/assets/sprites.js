// pixel · dibujos de la casa (pixel art a escala 1 del lienzo de 216×384). No se edita: lo propio va en sprites({...}) de film.html.
// Cada dibujo: rows (renglones iguales, «.» = vacío) y colors (letra → #rrggbb).
(function (G) {
  // Letras 5×7: cada renglón en hex (bit 16 = columna izquierda). Las del short original se quedan tal cual.
  G.PX_FONT = { A: "0e11111f111111", B: "1e11111e11111e", C: "0e11101010110e", D: "1e11111111111e", E: "1f10101e10101f", F: "1f10101e101010", G: "0e11101713110f", H: "1111111f111111", I: "0e04040404040e", J: "0702020202120c", K: "11121418141211", L: "1010101010101f", M: "111b1515111111", N: "11191513111111", O: "0e11111111110e", P: "1e11111e101010", Q: "0e11111115120d", R: "1e11111e141211", S: "0f10100e01011e", T: "1f040404040404", U: "1111111111110e", V: "11111111110a04", W: "1111111515150a", X: "11110a040a1111", Y: "11110a04040404", Z: "1f01020408101f",
    0: "0e11131519110e", 1: "040c040404040e", 2: "0e11010204081f", 3: "1f02040201110e", 4: "02060a121f0202", 5: "1f101e0101110e", 6: "0608101e11110e", 7: "1f010204080808", 8: "0e11110e11110e", 9: "0e11110f01020c",
    $: "040f140e051e04", ",": "00000000040408", ".": "00000000000c0c", ":": "00040400040400", ";": "000c0c000c0408", "-": "0000001f000000", "+": "0004041f040400", "/": "01010204081010", "%": "18190204081303", "#": "0a0a1f0a1f0a0a", "!": "04040404040004", "?": "0e110102040004", "¡": "04000404040404", "¿": "0400040810110e", "(": "02040808080402", ")": "08040202020408", "'": "04040800000000", "&": "0c12140815120d", "@": "0e11171517100e", "*": "0004150e150400", "=": "00001f001f0000", " ": "00000000000000" };

  // Iconos de 7×7 para las tarjetas (un color: el de la letra)
  G.PX_ICONS = {
    cake: ["...#...", "..###..", ".......", "#######", "#.#.#.#", "#######", "#######"],
    box: [".#####.", "#..#..#", "#######", "#..#..#", "#..#..#", "#.....#", "#######"],
    calendar: [".#...#.", "#######", "#######", "#.....#", "#.#.#.#", "#.....#", "#######"],
    clock: [".#####.", "#..#..#", "#..#..#", "#..##.#", "#.....#", "#.....#", ".#####."],
    cart: ["#......", ".######", ".#....#", ".######", ".#.....", "..#..#.", "..#..#."],
    heart: [".##.##.", "#######", "#######", "#######", ".#####.", "..###..", "...#..."],
    star: ["...#...", "..###..", "#######", ".#####.", "..###..", ".##.##.", ".#...#."],
    tooth: [".##.##.", "#######", "#######", ".#####.", ".##.##.", ".#...#.", ".#...#."],
    paw: [".#...#.", ".#.#.#.", "...#...", "#.....#", "..###..", ".#####.", ".#####."],
    car: [".......", ".####..", ".#..##.", "#######", "#######", ".##.##.", "......."],
    truck: ["####...", "####.#.", "####..#", "#######", "#######", ".#...#.", "......."],
    money: [".......", "#######", "#.....#", "#.###.#", "#.....#", "#######", "......."],
    person: ["..###..", "..###..", "...#...", ".#####.", "#.###.#", "..#.#..", "..#.#.."],
    bell: ["...#...", "..###..", ".#####.", ".#####.", ".#####.", "#######", "...#..."],
    scissors: ["#.....#", ".#...#.", "..#.#..", "...#...", ".##.##.", "#..#..#", ".##.##."],
    cup: [".#.#...", "#.#....", "######.", "#####.#", "#####.#", "######.", ".####.."],
    bag: ["..###..", ".#...#.", "#######", "#######", "#######", "#######", "#######"],
    house: ["...#...", "..###..", ".#####.", "#######", ".#...#.", ".#.#.#.", ".#.#.#."],
    bread: [".......", ".#####.", "#######", "#.#.#.#", "#######", "#######", "......."],
    flower: [".#.#.#.", ".#####.", ".#####.", "..###..", "...#...", ".#.#.#.", "..###.."],
    check: ["......#", ".....##", "#...##.", "##.##..", ".###...", "..#....", "......."],
  };

  // Utilería del escritorio (a los lados del teclado). Se ve de día; de noche se oscurece sola.
  G.PX_PROPS = {
    mug: "code", plant: "code",
    cake: { rows: [
      "........f.........", ".......fyf........", "........c.........", "........c.........",
      "..wwwwwwwwwwwwww..", ".wwwwwwwwwwwwwwww.", ".wpwwwpwwwwpwwwpw.", ".pppppppppppppppp.", ".pPpppPpppPpppPpp.", ".wwwwwwwwwwwwwwww.",
      ".pppppppppppppppp.", ".pppppppppppppppp.", "ssssssssssssssssss", "SSSSSSSSSSSSSSSSSS", "......SSSSSS......", ".....ssssssss....." ],
      colors: { f: "#ffb347", y: "#fff2a8", c: "#7fd6c8", w: "#fffaf0", p: "#f59bb5", P: "#e0708f", s: "#e6e9f2", S: "#aeb6cc" } },
    cupcakes: { rows: [
      "....r.........r...", "...wWw.......wWw..", "..wwwwW.....wwwwW.", ".wwwwwwW...wwwwwwW", ".wWwwwwW...wWwwwwW", ".kKkKkKk...kKkKkKk",
      ".kKkKkKk...kKkKkKk", "..kKkKk.....kKkKk.", "..kKkKk.....kKkKk.", "..kKkKk.....kKkKk." ],
      colors: { r: "#e0407a", w: "#fff6f0", W: "#f6c6d6", k: "#7fd6c8", K: "#55ad9f" } },
    flowers: { rows: [
      "..r.....y.....", ".rRr...yYy....", "..r..p..y.....", "..g.pPp.g.....", "...g.p.g......", "....ggg.......",
      ".....g........", "...vvvvv......", "..vVvvvvv.....", "..vVvvvvv.....", "..vVvvvvv.....", "...vvvvv......" ],
      colors: { r: "#ee5366", R: "#ffd95a", y: "#ffd95a", Y: "#ee7a5c", p: "#f59bb5", P: "#fff2a8", g: "#45934a", v: "#7c7be0", V: "#a9a8f5" } },
    books: { rows: [
      "...aaaaaaaaaaaa...", "...aAAAAAAAAAAa...", "...aaaaaaaaaaaa...", ".bbbbbbbbbbbbbb...", ".bBBBBBBBBBBBBb...", ".bbbbbbbbbbbbbb...",
      "..ccccccccccccccc.", "..cCCCCCCCCCCCCCc.", "..ccccccccccccccc." ],
      colors: { a: "#ee7a5c", A: "#fff6e6", b: "#7c7be0", B: "#fff6e6", c: "#45934a", C: "#fff6e6" } },
    bag: { rows: [
      "....kkkkk.....", "...k.....k....", "...k.....k....", ".bbbbbbbbbbb..", ".bBbbbbbbbbb..", ".bBbbbbbbbbb..", ".bBbbbwwbbbb..",
      ".bBbbwbbwbbb..", ".bBbbbwwbbbb..", ".bBbbbbbbbbb..", ".bbbbbbbbbbb.." ],
      colors: { k: "#6b3d22", b: "#ee7a5c", B: "#ff9f80", w: "#fff6e6" } },
    toolbox: { rows: [
      "......kkkkkk......", "......k....k......", ".rrrrrrrrrrrrrrrr.", ".rRRRRRRRRRRRRRRr.", ".kkkkkkkyykkkkkkk.", ".rrrrrrrrrrrrrrrr.", ".rrrrrrrrrrrrrrrr.",
      ".rrrrrrrrrrrrrrrr." ],
      colors: { k: "#3c3350", r: "#e0505a", R: "#ff8a8a", y: "#ffd95a" } },
    bowl: { rows: [
      "...bBbbBbbBbbB..", "..bbbBbbbBbbbBb.", ".rrrrrrrrrrrrrrr", "rrRRRRRRRRRRRRrr", ".rrrrrrrrrrrrrr.", "..rrrrrrrrrrrr.." ],
      colors: { b: "#a56a35", B: "#d08a4a", r: "#7c7be0", R: "#a9a8f5" } },
  };

  // Herramientas: la «cabeza» (lo que pega) mira a la izquierda. Con Ghosty flotan a su lado; sin Ghosty, una es el héroe.
  G.PX_TOOLS = {
    wrench: { rows: ["..hhhhh...............", ".hhssssh........hhh...", "hhss...hhhhhhhhhhsss..", "hs.....sssssssssss.ss.", ".......ssssssssss...s.", "ss.....sssssssssss.ss.", "ssdd...dddddddddddsdd.", ".ddddddd........ddd...", "..ddddd..............."],
      colors: { h: "#f4f8ff", s: "#aebbd0", d: "#6c7c9c" } },
    hammer: { rows: [".hhhhhh..................", "hhssssss.................", "hsssssssbbbbbbbbbbbbbbbbb", "dsssssssbBBBBBBBBBBBBBBBB", "dsssssssBBBBBBBBBBBBBBBB.", "ddssssd..................", ".ddddd..................."],
      colors: { h: "#f4f8ff", s: "#aebbd0", d: "#6c7c9c", b: "#e0a060", B: "#9a5a2a" } },
    broom: { rows: ["yY.......................", "yyYy.....................", "yYyyRR...................", "yyYyRRbbbbbbbbbbbbbbbbbbb", "yYyyRRbBBBBBBBBBBBBBBBBBB", "yyYyRRBBBBBBBBBBBBBBBBBB.", "yYyyRR...................", "yyYy.....................", "yY......................."],
      colors: { y: "#f1c75b", Y: "#c9973a", R: "#e0505a", b: "#e0a060", B: "#9a5a2a" } },
    rollingpin: { rows: ["....wwwwwwwwwwwwwwww....", "bb..wwwwwwwwwwwwwwww..bb", "bbbbWWWWWWWWWWWWWWWWbbbb", "bb..WWWWWWWWWWWWWWWW..bb", "....DDDDDDDDDDDDDDDD...."],
      colors: { w: "#f6d6a0", W: "#e0b070", D: "#b07c44", b: "#9a5a2a" } },
    whisk: { rows: ["...ssss.................", "..s.ss.s................", ".s.s..s.s...............", "s.s.ss.s.sbbbbbbbbbbbbb.", "s.s.ss.s.sbBBBBBBBBBBBBB", "s.s.ss.s.sBBBBBBBBBBBBB.", ".s.s..s.s...............", "..s.ss.s................", "...ssss................."],
      colors: { s: "#dfe5f0", b: "#ee7a5c", B: "#b8503a" } },
    spatula: { rows: ["ssssss..................", "shhhhs..................", "shhhhsss................", "shhhhs..bbbbbbbbbbbbbbbb", "shhhhssbbBBBBBBBBBBBBBBB", "shhhhs..BBBBBBBBBBBBBBB.", "shhhhsss................", "shhhhs..................", "ssssss.................."],
      colors: { s: "#8a96b4", h: "#dfe5f0", b: "#ee7a5c", B: "#b8503a" } },
    toothbrush: { rows: [".wWwWwWw.................", ".wWwWwWw.................", ".wWwWwWw.................", "bbbbbbbbbbbbbbbbbbbbbbbb.", "bBBBBBBBBBBBBBBBBBBBBBBBb", ".BBBBBBBBBBBBBBBBBBBBBBB."],
      colors: { w: "#ffffff", W: "#9fe6da", b: "#7c7be0", B: "#4f4eb0" } },
    pencil: { rows: ["...yyyyyyyyyyyyyyyyyyppp", ".wwYYYYYYYYYYYYYYYYYYppp", "kwwyyyyyyyyyyyyyyyyyyppp", ".wwYYYYYYYYYYYYYYYYYYppp", "...yyyyyyyyyyyyyyyyyyppp"],
      colors: { k: "#2b2540", w: "#f6d6a0", y: "#ffd95a", Y: "#e0a93a", p: "#f59bb5" } },
  };
  // Héroes sin Ghosty: versiones gorditas de las herramientas (el motor les pone ojos). Las que no estén aquí usan la de PX_TOOLS.
  G.PX_HEROES = {
    rollingpin: { rows: ["......wwwwwwwwwwwwwwww......", ".....whhhhwwwwwwwwwwwww.....", ".....wwwwwwwwwwwwwwwwww.....", ".bbbbwwwwwwwwwwwwwwwwwwbbbb.", "bbbbbwwwwwwwwwwwwwwwwwwbbbbb", "bbbbbWWWWWWWWWWWWWWWWWWbbbbb", ".BBBBWWWWWWWWWWWWWWWWWWBBBB.", ".....DDDDDDDDDDDDDDDDDD.....", ".....DDDDDDDDDDDDDDDDDD.....", "......DDDDDDDDDDDDDDDD......"], colors: { w: "#f6d6a0", W: "#e0b070", D: "#b07c44", h: "#fff1d6", b: "#9a5a2a", B: "#6e3e1c" } },
    broom: { rows: ["YyY.......................", "yYyY......................", "YyYyYyRRR.................", "yYyYyYRRR.................", "YyYyYyRRRbbbbbbbbbbbbbbbbb", "yYyYyYRRRbbbbbbbbbbbbbbbbb", "YyYyYyRRRBBBBBBBBBBBBBBBBB", "yYyYyYRRR.................", "YyYyYyRRR.................", "yYyY......................", "YyY......................."], colors: { y: "#f1c75b", Y: "#c9973a", R: "#e0505a", b: "#e0a060", B: "#9a5a2a" } },
    hammer: { rows: [".hhhhhhh..................", "hhhhhhhhh.................", "sssssssss.................", "sssssssss.................", "sssssssssbbbbbbbbbbbbbbbbb", "sssssssssbbbbbbbbbbbbbbbbb", "sssssssssBBBBBBBBBBBBBBBBB", "sssssssss.................", "sssssssss.................", "ddddddddd.................", ".ddddddd.................."], colors: { h: "#f4f8ff", s: "#aebbd0", d: "#6c7c9c", b: "#e0a060", B: "#9a5a2a" } },
  };
})(window);
