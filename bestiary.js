/* BESTIARY - DRAFT WORDING, edit freely. Shown as a card the first time each creature comes near, and kept in the Journal.
   Fields: name, weapon (what works), button (what to press), hit (what happens when you hit it), danger (what it does to you), tip. */
window.KESA_DATA = window.KESA_DATA || {};
window.KESA_DATA.bestiary = {
  wraith: { name: 'Dust wraith', where: 'Comes out at night. Will not enter the plaza.',
    weapon: 'Staff (fists are weak)', hit: 'It flashes white and is knocked back. Three or four staff hits fade it away.',
    danger: 'Touch: 10 damage every 1.5 seconds.', tip: 'Block with the shield to take less damage.' },
  crawler: { name: 'Silt crawler', where: 'Creeps to the filter and fouls the water.',
    weapon: 'Staff or fists', hit: 'One or two hits squash it. It drops a few Marks.',
    danger: 'Eats the filter: the filter health falls and the water turns black.', tip: 'Kill crawlers near the filter first. They are fast but weak.' },
  guard: { name: 'Rust Guard', where: 'Stands at the water and will not leave.',
    weapon: 'Staff, best after a perfect block', hit: 'Hits make it flash. After a perfect block it is stunned and takes double damage.',
    danger: 'Slow club swing that hits for 16. It raises its arm and glows orange just before it swings.', tip: 'Raise the shield the moment it glows, or step back out of reach.' },
  spitter: { name: 'Sludge spitter', where: 'Stays back and throws mud.',
    weapon: 'Staff, so you must run up to it', hit: 'Two staff hits pop it.',
    danger: 'Mud balls for 8 damage, about every three seconds.', tip: 'Block the mud with the shield, then close the gap.' }
};
