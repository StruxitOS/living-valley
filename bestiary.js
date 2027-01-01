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
    danger: 'Mud balls for 8 damage, about every three seconds.', tip: 'Block the mud with the shield, then close the gap.' },
  raider: { name: 'Ashen raider', where: 'Comes from the dry road in raids. Wears a grey clay mask.',
    weapon: 'Any weapon. Spear keeps them at a distance', hit: 'Three or four hits drop one. It is knocked back and fades away.',
    danger: 'Knife slashes for 8. If you ignore it, it goes for the filter or the generator.', tip: 'Fight them away from what they are trying to steal.' },
  soldier: { name: 'Ashen soldier', where: 'Leads the later waves of a raid. Carries a long blade.',
    weapon: 'Sword, hammer or arc gun', hit: 'Takes many hits. The forge hammer stuns it.',
    danger: 'Sword cuts for 14 with a longer reach.', tip: 'Back off after it swings, then strike. Stun it with the hammer.' },
  marksman: { name: 'Ashen marksman', where: 'Keeps its distance and fires arc bolts.',
    weapon: 'Anything that closes the gap. Arc guns reach it', hit: 'Fragile. Two or three hits.',
    danger: 'Arc bolts for 7 damage, and they hit the filter or generator too.', tip: 'Block the bolts with the shield, then run it down.' }
};
