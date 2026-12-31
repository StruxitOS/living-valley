/* CHARACTER DATA - edit freely. Names, titles and positions are PROPOSED, not canon.
   Placement:  at: [x, z]            a spot in the valley
               channel: [x, offset]  a spot on the bank of the dry channel (offset in metres from the centre line)
   radius: how far they wander from their anchor while working.
   focus:  what they face while working (x, z). */
window.KESA_DATA = window.KESA_DATA || {};
window.KESA_DATA.characters = [
  { id: 'tano',     name: 'Tano',     title: 'Hydrologist',   color: '#3d9bd0', channel: [34, 3.2],  radius: 1.6, focusChannel: true, look: { skin: '#6b4430', hair: 'wrap',   hairColor: '#2d6f8f', accent: '#1d5f7a', acc: 'staff' } },
  { id: 'zuri',     name: 'Zuri',     title: 'Energy',        color: '#f2b134', at: [-20, -5.6],     radius: 1.4, focus: [-22, -7.5], look: { skin: '#4a2e22', hair: 'crown',  hairColor: '#1c1410', accent: '#7a4a1a', acc: 'coil' } },
  { id: 'lulu',     name: 'Lulu',     title: 'Mathematics',   color: '#9a7bd1', at: [-34, -22],      radius: 3.0, focus: [-34, -24], look: { skin: '#7a5238', hair: 'braids', hairColor: '#171210', accent: '#5b3f8e', acc: 'tablet' } },
  { id: 'naledi',   name: 'Naledi',   title: 'Ecology',       color: '#5da05a', at: [10, -33],       radius: 4.0, focus: [10, -38], look: { skin: '#5a3a28', hair: 'leaf',   hairColor: '#241a14', accent: '#3d6f3c', acc: 'pouch' } },
  { id: 'orion',    name: 'Orion',    title: 'Medicine',      color: '#dfe6e0', at: [14, -5.4],      radius: 1.6, focus: [14, -7.5], look: { skin: '#8a5e42', hair: 'cap',    hairColor: '#f2f4ee', accent: '#b9c4bd', acc: 'satchel' } },
  { id: 'aya',      name: 'Aya',      title: 'Memory',        color: '#c9743f', at: [-52, 10],       radius: 1.6, focus: [-54, 8], look: { skin: '#5e3b2a', hair: 'tall',   hairColor: '#1a1210', accent: '#9a5326', acc: 'beads' } },
  { id: 'bokang',   name: 'Bokang',   title: 'Materials',     color: '#b0482e', at: [26, -3],        radius: 2.0, focus: [28, -3.5], look: { skin: '#3f261c', hair: 'bald',   hairColor: '#1a1210', accent: '#7c3220', acc: 'hammer' } },
  { id: 'lerato',   name: 'Lerato',   title: 'Navigation',    color: '#2fb5a0', at: [20, -54],       radius: 5.0, focus: [22, -70], look: { skin: '#744a34', hair: 'braids', hairColor: '#120e0c', accent: '#1f8a78', acc: 'compass' } },
  { id: 'katlego',  name: 'Katlego',  title: 'Communication', color: '#d94f8a', at: [-28, 18],       radius: 1.8, focus: [-30, 19], look: { skin: '#5c3a2c', hair: 'crown',  hairColor: '#1b1411', accent: '#a83768', acc: 'antenna' } },
  { id: 'thandiwe', name: 'Thandiwe', title: 'Strategy',      color: '#8c2f4a', at: [0, -6],         radius: 3.0, focus: [0, -2], look: { skin: '#4d3024', hair: 'tall',  hairColor: '#150f0d', accent: '#5e1f34', acc: 'cloak' } },
  { id: 'azania',   name: 'Azania',   title: 'Integration',   color: '#c7b9a0', at: [6, -2.5],       radius: 1.5, focus: [4, 4], look: { skin: '#6f4733', hair: 'wrap',   hairColor: '#d8cbb0', accent: '#a79677', acc: 'halo' } },
  // not one of the twelve: a village elder, used for the settlement's reaction
  { id: 'elder',    name: 'Elder',    title: '',              color: '#6b5a4a', at: [-9, -4],        radius: 1.2, focus: [-9, 2], isElder: true, look: { skin: '#5b3d2e', hair: 'elder',  hairColor: '#e8e4da', accent: '#4a3a2c', acc: 'cane' } }
];
