/* DIALOGUE DATA - edit freely. Placeholder lines, not final writing.
   Each character can have these sets. The game picks the most specific one that applies:
     afterWater   the water is flowing
     pumpTaken    the player took the well pump's valve and the well is failing
     afterReturn  the player has had the Return
     intro        default
   A line is plain text, or { text: '...', flag: 'name' } to set a flag when it is shown.
   Rule: nobody explains the lore. People talk about their work and what they can see. */
window.KESA_DATA = window.KESA_DATA || {};
window.KESA_DATA.dialogue = {
  tano: {
    intro: [
      { text: "You came along the bed. Good. Walk it slowly next time.", flag: 'metTano' },
      "Put your hand down here. Feel that? It's cooler. The water went somewhere, it didn't just stop.",
      "Everyone says the channel is dead. Everyone says the same thing about the old building at the west end.",
      "I can't make either of them do anything. I just know where to look."
    ],
    afterReturn: [
      "You've been inside. You're looking at the channel differently.",
      "I'm not going to ask what happened in there.",
      "Whatever you need, ask Bokang about the parts. He knows every scrap in this village."
    ],
    pumpTaken: [
      "The well's slowing. I can hear it from here.",
      "Be quick."
    ],
    afterWater: [
      "It's coming down the bed. Listen.",
      "There's more under the ground than the channel can carry. We should talk about that."
    ]
  },

  elder: {
    intro: [
      "Channel's been dry longer than I've been alive.",
      "Don't go near the old building. Nothing in there works anymore."
    ],
    afterReturn: [
      "You went in, didn't you.",
      "I can see it on you. Never mind."
    ],
    pumpTaken: [
      "Someone's pulled the pump apart. I hope that was worth it."
    ],
    afterWater: [
      "Where did you learn to do that?",
      "No. Don't answer. I'm not sure I want to know yet."
    ]
  },

  bokang: {
    intro: [
      "Keep this village running on scraps. If it breaks, I fix it. If it can't be fixed, I fix it anyway.",
      "If you need something made, bring me the shape of it."
    ],
    afterReturn: [
      { text: "Valve, seal and coupling? That's an odd list. You know exactly what you want, don't you.", flag: 'bokangExplained' },
      "The best valve in the valley is in the well pump. Pull it and the well starts to fail. Slowly at first, then not so slowly.",
      "Or there's the old ruin to the south-east. There might be another valve in there. Might be nothing. The floor's rotten in places.",
      "The seal, there's a spare in that old building, if you can get the door open. Zuri has a coupling she's given up on."
    ],
    pumpTaken: [
      "You pulled it. Fine. It's your call.",
      "Hurry up and make it count."
    ],
    afterWater: [
      "Look at that pressure. I couldn't build a pipe that even if I tried for a hundred years.",
      "I'd like to see how it works."
    ]
  },

  zuri: {
    intro: [
      "Don't touch that. It bit me last week. It'll bite you harder.",
      "If I could get a steady current out of this, the whole east row would have light."
    ],
    afterReturn: [
      "If you're after the coupling on the bench, take it. It's never worked for me."
    ],
    afterWater: [
      "Something just woke up on my meter. I didn't do that.",
      "I'd really like to know who did."
    ]
  },

  lulu: {
    intro: [
      "Forty-one steps between marks, every time. Somebody built this on purpose.",
      "I keep measuring it. The numbers keep being right. That's what bothers me."
    ],
    afterWater: [
      "The flow is too even. Nothing built by hand is that even."
    ]
  },

  naledi: {
    intro: [
      "Three seasons of failed beans on this slope. The soil isn't the problem. The water is.",
      "Watch where you step. Everything here is barely alive."
    ],
    afterWater: [
      "The lowest terrace is greening. But look at the channel. That water is black.",
      "I won't put black water on a seed. Not even mine."
    ],
    afterClean: [
      "I watered the lowest terrace from the channel. Nothing wilted.",
      "Tell me you can see the green too."
    ]
  },

  orion: {
    intro: [
      "Half the people I treat are thirsty, not sick. I can't treat that.",
      "Come back if you cut yourself on something."
    ],
    afterWater: [
      "Look at it. It's black. Nobody drinks that, not even boiled.",
      "Forty years of dead pipe in the ground. It will take something to clean what comes out."
    ],
    afterClean: [
      "Clear. I held a cup up to the sun and I could see through it.",
      "Boil it anyway. Then drink as much as you like."
    ]
  },

  aya: {
    intro: [
      "These marks repeat. It's a language, or a map, or an instruction.",
      "Every time I read it, it says something slightly different."
    ],
    afterWater: [
      "The marks by the door. They were dark yesterday.",
      "It's still writing."
    ]
  },

  lerato: {
    intro: [
      "From the ridge you can see where the old channel came from. A straight line, west to east.",
      "Nothing natural does that."
    ],
    afterWater: [
      "Whatever you did, I'm going up to look.",
      "Come if you want. The view will be different now."
    ]
  },

  katlego: {
    intro: [
      "Half a mast and no signal. But the dish still turns when the wind is right.",
      "Somebody used to talk to this thing."
    ],
    afterWater: [
      "Something pinged my receiver. Once. Then nothing.",
      "I'm not sure I want it to ping again."
    ]
  },

  thandiwe: {
    intro: [
      "Water is rationed by the bucket. Every bucket is a decision, and every decision is mine.",
      "Don't make it harder."
    ],
    afterReturn: [
      "You've been to the old building. People noticed.",
      "If you're going to take something from this village, tell me first."
    ],
    pumpTaken: [
      "You took the pump valve. Without asking the meeting.",
      "It had better be worth it."
    ],
    afterWater: [
      "Then the ration ends today.",
      "I'll need to think about what comes after."
    ]
  },

  azania: {
    intro: [
      "I'm only watching. Everything here depends on something else. Have you noticed?",
      "Pull on one thread and three others move."
    ],
    afterWater: [
      "Water, soil, light, mood. Four things changed at once.",
      "They were always joined."
    ]
  }
};

/* Reaction lines shown above people's heads as the water passes them.
   x is where the leading edge of the water has to reach to trigger the line. */
window.KESA_DATA.barks = [
  { x: -46, npc: 'aya',      text: "The marks by the door... they just lit." },
  { x: -24, npc: 'zuri',     text: "That's current. Where is that coming from?" },
  { x: -8,  npc: 'thandiwe', text: "Stop the ration. Everyone, stop." },
  { x: 6,   npc: 'elder',    text: "...who showed her how to do that?" },
  { x: 14,  npc: 'orion',    text: "It's black. Why is it black?" },
  { x: 26,  npc: 'bokang',   text: "Listen to that pressure." },
  { x: 34,  npc: 'tano',     text: "...it's really running." }
];
window.KESA_DATA.wellBarks = [
  { at: 0.65, npc: 'thandiwe', text: "The well's slowing." },
  { at: 0.30, npc: 'orion',    text: "Nothing in the bucket. Nothing at all." },
  { at: 0.02, npc: 'elder',    text: "The well has run dry." }
];
