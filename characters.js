/* CHARACTER DATA - edit freely. Names, titles and positions are PROPOSED, not canon.
   Placement:  at: [x, z]            a spot in the valley
               channel: [x, offset]  a spot on the bank of the dry channel (offset in metres from the centre line)
   radius: how far they wander from their anchor while working.
   focus:  what they face while working (x, z). */
window.KESA_DATA = window.KESA_DATA || {};
window.KESA_DATA.characters = [
  { id: 'tano',     name: 'Tano',     title: 'Hydrologist',   color: '#3d9bd0', channel: [34, 3.2],  radius: 1.6, focusChannel: true },
  { id: 'zuri',     name: 'Zuri',     title: 'Energy',        color: '#f2b134', at: [-20, -5.6],     radius: 1.4, focus: [-22, -7.5] },
  { id: 'lulu',     name: 'Lulu',     title: 'Mathematics',   color: '#9a7bd1', at: [-34, -22],      radius: 3.0, focus: [-34, -24] },
  { id: 'naledi',   name: 'Naledi',   title: 'Ecology',       color: '#5da05a', at: [10, -33],       radius: 4.0, focus: [10, -38] },
  { id: 'orion',    name: 'Orion',    title: 'Medicine',      color: '#dfe6e0', at: [14, -5.4],      radius: 1.6, focus: [14, -7.5] },
  { id: 'aya',      name: 'Aya',      title: 'Memory',        color: '#c9743f', at: [-52, 10],       radius: 1.6, focus: [-54, 8] },
  { id: 'bokang',   name: 'Bokang',   title: 'Materials',     color: '#b0482e', at: [26, -3],        radius: 2.0, focus: [28, -3.5] },
  { id: 'lerato',   name: 'Lerato',   title: 'Navigation',    color: '#2fb5a0', at: [20, -54],       radius: 5.0, focus: [22, -70] },
  { id: 'katlego',  name: 'Katlego',  title: 'Communication', color: '#d94f8a', at: [-28, 18],       radius: 1.8, focus: [-30, 19] },
  { id: 'thandiwe', name: 'Thandiwe', title: 'Strategy',      color: '#8c2f4a', at: [0, -6],         radius: 3.0, focus: [0, -2] },
  { id: 'azania',   name: 'Azania',   title: 'Integration',   color: '#c7b9a0', at: [6, -2.5],       radius: 1.5, focus: [4, 4] },
  // not one of the twelve: a village elder, used for the settlement's reaction
  { id: 'elder',    name: 'Elder',    title: '',              color: '#6b5a4a', at: [-9, -4],        radius: 1.2, focus: [-9, 2], isElder: true }
];
