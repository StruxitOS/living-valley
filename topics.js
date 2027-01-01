/* CONVERSATION TOPICS - edit freely. Placeholder writing, not canon.
   After a character's opening lines, the player can ask about topics until they choose Leave.
   Each topic:  { label: 'what the button says', lines: [...] }
   `lines` is an array, or an object with a `base` array and optional alternatives:
        afterReturn   the player has had the Return
        pumpTaken     the well pump's valve was taken
        afterWater    the water is flowing
   Rule: nobody explains the lore. People talk about their work, their hands, and what they can see. */
window.KESA_DATA = window.KESA_DATA || {};
window.KESA_DATA.topics = {

  tano: [
    { label: 'What do you listen for?', lines: [
      "The ground has a pulse. Slow, like someone asleep.",
      "Water that's been gone forty years still leaves a sound. The soil remembers where it ran.",
      "I kneel here every morning. The others think I'm praying. I'm measuring."] },
    { label: 'The old building at the west end', lines: {
      base: ["The water works. Everything in this valley used to start there.", "I've stood at that door a hundred times. I have never made myself push it."],
      afterReturn: ["You went in. You went all the way in.", "I won't ask what it was. Some answers you don't hand around."],
      afterWater: ["It runs. I keep waiting to wake up and find the bed dry again."] } },
    { label: 'The others', lines: [
      "Bokang says every nail in this valley has a name. He isn't wrong.",
      "Zuri has never finished a sentence about power without pointing at a wire.",
      "We argue, all of us. Mostly about water. That's how I know we're still alive."] }
  ],

  zuri: [
    { label: 'Can you make me something to block with?', when: 'weapon', flag: 'gotShield', lines: [
      "A shield. Yes. I have a pod door that was never any use as a door.",
      "Hold the block button and face what comes at you. It takes most of the hit, but it tires you. Don't hide behind it forever.",
      "Raise it at the last moment, just as the blow lands. A good block throws them off balance. Take it. Carry it well."] },
    { label: 'What are you building?', lines: [
      "A way to make a little go a long way. Everything here runs on a little.",
      "That coil on my back is the third version. The first two taught me humility.",
      "Don't touch the copper. It looks harmless. It isn't."] },
    { label: 'The power coupling', lines: {
      base: ["The coupling on the bench? It's off an old panel. Good metal, bad history.", "If something big ever needs power, that's what it'll plug into. I've kept it clean."],
      afterReturn: ["You want it for the old building. Of course you do.", "Take it. I'd rather it were used than admired."],
      afterWater: ["It's drawing. I can feel it in my teeth.", "Whatever you did, the whole valley is running a little warmer."] } },
    { label: 'Lulu', lines: [
      "Lulu counts my mistakes. Out loud. With percentages.",
      "She's usually right, which is the worst part."] }
  ],

  lulu: [
    { label: 'What are you measuring?', lines: [
      "That wall? One mark per metre. The old people laid it out so you'd never be lost.",
      "I check it each week. It's drifted two centimetres since I started. The ground is moving.",
      "Nobody finds that frightening. I find it fascinating, and a little frightening."] },
    { label: 'Can numbers fix the water?', lines: {
      base: ["The well gives about what we use. About. That 'about' is where villages die.", "I can tell you how long it lasts. I can't tell you what to do about the number."],
      pumpTaken: ["The well's output is falling. I made a graph. You won't enjoy the graph.", "Roughly three minutes of real time before the basin is a puddle. Choose well."],
      afterWater: ["The new flow is wrong, by my numbers. Too much, too steady. Something is regulating it.", "I want to know what."] } },
    { label: 'Zuri', lines: [
      "Zuri says I take the fun out of everything. I say I put the survivors back in.",
      "We've agreed to disagree. Or at least, I've agreed that she disagrees."] }
  ],

  naledi: [
    { label: 'What grows here?', lines: [
      "Sorghum on the lower terrace, if it rains. Beans if I'm lucky. Weeds always.",
      "I keep a seed from everything that survives. Survival is the only breeding programme we have.",
      "These terraces are older than the village. Someone planned them. I just keep them from forgetting."] },
    { label: 'The terraces and the water', lines: {
      base: ["Every terrace was cut to catch water that doesn't come anymore.", "I water by hand from the well. It's like feeding a giant with a spoon."],
      pumpTaken: ["The well's dropping. I can see it from the second terrace. Please, whoever took the valve, hurry."],
      afterWater: ["Look at them. Look at the green.", "I haven't cried in years and I don't plan to start in front of the new girl."] } },
    { label: 'Cloth for a filter', when: 'mission', lines: [
      "The clean cloth is on the rack by the terrace. Take one piece. Not the good one.",
      "Fold it over the last layer. It catches what the sand misses."] },
    { label: 'Medicine and the clinic', lines: [
      "Orion hates my herbs. Then he asks me for them.",
      "We work well together as long as neither of us says so."] }
  ],

  orion: [
    { label: 'Is clear water safe to drink?', when: 'clean', flag: 'boilTaught', lines: [
      "Clear is not the same as clean. The filter takes out the dirt and the black. It does not take out what you cannot see.",
      "Boil it. A full rolling boil, then let it cool. Fire is the oldest medicine we have.",
      "Fill the cans at the filter. Gather firewood from the piles in the bush, two pieces for each pot. Light the fire in the plaza. Then carry the water to the homes. Start with the ones with children."] },
    { label: 'What do you do here?', lines: [
      "Fevers, cuts, bad teeth, and the occasional broken heart. Mostly fevers.",
      "The old world could cure nearly all of it. I'm teaching myself from what survived.",
      "Most of medicine is washing your hands. That's the part that needs clean water."] },
    { label: 'About the water', lines: {
      base: ["The well water isn't bad. It isn't good. It's a risk I measure every morning.", "Boil it. Always boil it. I will say it until I am dead."],
      pumpTaken: ["If the well fails, people drink from the cistern. The cistern is how we lose children.", "I'm not telling you what to do. I'm telling you what the numbers do."],
      afterWater: ["Running water. Do you understand what that means for a clinic?", "And it's black. I can't wash a wound in that.", "Dirt in the pipes, forty years of it. We have to filter it."],
      afterClean: ["Running water that I can see through. I'm going to wash my hands and I'm going to enjoy it."] } },
    { label: 'The black water', when: 'water', flag: 'filterMission', lines: {
      base: ["Black water means dirt, ash and rust. Maybe worse. The pipes sat dry for forty years.", "We need a filter. Layers. Gravel first, then sand, then charcoal, then cloth to catch what is left.", "Charcoal from Bokang's forge. Cloth from the rack near Naledi's terraces. Sand from the channel bank. Gravel from the old road piers.", "Bring all four to the bank just east of the old water works. Build it there, before the water reaches the village."],
      afterClean: ["It worked. Do you know how rare it is for something to work the first time?"] } },
    { label: 'Are you all right?', lines: {
      base: ["Me? I'm fine. People always ask the medic last.", "Ask me again in a year."],
      afterReturn: ["You look like someone who has seen something. Eat. Sleep. Don't tell anyone until you've done both."] } }
  ],

  aya: [
    { label: 'What do you keep?', lines: [
      "Everything that isn't written down. Songs, names, who married whom, which spring dried first.",
      "These beads are a calendar. One for every bad year. I stopped threading them last winter.",
      "Memory isn't a wall. It's a river. You keep it alive by letting it move."] },
    { label: 'The old marks by the facility', lines: {
      base: ["The marks near the west door have been there since before the oldest story.", "Children are told not to touch them. Children touch them. Nothing has ever happened. That's why we stopped worrying."],
      afterReturn: ["You touched them, didn't you.", "That's all right. I won't write it down unless you tell me to."],
      afterWater: ["The marks glow now. The children are very quiet about it.", "I think that means they're listening too."] } },
    { label: 'Why Kesa?', lines: [
      "People call this place a hollow because it's low. I think it's because it holds things.",
      "Water, voices. Silence, once the water stopped."] }
  ],

  bokang: [
    { label: 'Do you have something I can fight with?', when: 'weapon', flag: 'gotStaff', lines: {
      base: ["At night the dust stands up. Dust wraiths. They come from the edges where the lamps do not reach.",
      "They cannot cross the plaza. Stay near the fire and the lamps, and they lose interest. Walk out into the dark and you will meet them.",
      "Take this. Ironwood, I cut it myself. Press F or tap STRIKE. Swing when they are close, and not before. A tired arm is worse than none."] } },
    { label: 'How do you boil water without a kettle?', when: 'clean', flag: 'boilTaught', lines: [
      "A clay pot, a fire and patience. No lid needed. Watch for the big rolling bubbles.",
      "Orion will tell you why. I only know how. Dry acacia burns clean. Two pieces a pot."] },
    { label: 'What are you making?', lines: [
      "Whatever the valley asks for. Hinges. Pots. Once, a prosthetic hand.",
      "I don't make new metal. I convince old metal to try again.",
      "Don't lean on that table. It has opinions about weight."] },
    { label: 'Do you have a valve?', lines: {
      base: ["A valve assembly? A real one, like in the old building? No. The pump in the village has one, and the ruin east of here might.", "Both cost something. That's the rule with scrap."],
      afterReturn: ["You want the old valve. You've got that look.", "The pump has one. Take it and the well suffers. The ruin has one too, but the floor there is bad. Pick your cost."],
      pumpTaken: ["You took it from the pump. Fine. I would have. Make it count."],
      afterWater: ["It held. My little valve held. I will be insufferable about this for years."] } },
    { label: 'Charcoal for a filter', when: 'mission', lines: [
      "Charcoal? Take what you need from the pile by the forge. It's ash I don't mind losing.",
      "A good filter is mostly patience. Charcoal pulls the poison out. The rest only catches the lumps."] },
    { label: 'Tano', lines: [
      "Tano kneels by the channel like it owes him money.",
      "He's right about most things, which is why I never tell him."] }
  ],

  lerato: [
    { label: 'What are you looking at?', lines: [
      "The ridge. The sky. The way the dust moves in the afternoon.",
      "I'm learning where the wind comes from. If you know that, you know where weather will break, and where roads used to be.",
      "Someone has to look past the valley. I volunteered. Nobody else wanted to."] },
    { label: 'What is out there?', lines: {
      base: ["Beyond the ridge? Dust, mostly. Dry plain. Old highways, if you know how to read them.", "I've been as far as the second ridgeline. I turned back. I don't say why."],
      afterWater: ["Go up to the ridge. The view has changed. I won't spoil it.", "Something is standing out there that wasn't standing yesterday."] } },
    { label: 'Can I climb the ridge?', lines: [
      "There's a path. It's on the north side, past the terraces. A ring of stones marks the top.",
      "Watch your footing. It's a long way down and nobody carries stretchers up there."] }
  ],

  katlego: [
    { label: 'What does communication mean here?', lines: [
      "We don't have a network. We have me, a mast, a few mirrors, and a lot of shouting.",
      "Everything that happens in this valley reaches everyone in six minutes. I made sure.",
      "Gossip is just very fast news. I'm in the business of fast news."] },
    { label: 'Can you reach anyone outside?', lines: {
      base: ["I've been listening for years. Mostly static. Sometimes a voice, very far, very brief.", "I don't tell anyone about the voices. It makes people sad. Then it makes them hopeful. That's worse."],
      afterReturn: ["Strange. The static changed while you were inside the old building.", "Probably a coincidence. I don't believe in those."],
      afterWater: ["I heard it again today. A tone, steady. Not a voice. Something answering.", "Don't tell anyone yet. I'm still deciding what to say."] } },
    { label: 'Thandiwe', lines: [
      "Thandiwe doesn't say what she thinks until she's thought it three times.",
      "I say what I think and then find out. It works for me."] }
  ],

  thandiwe: [
    { label: 'What does strategy mean in a place like this?', lines: [
      "Deciding what we can afford to lose. It's a smaller list than people believe.",
      "I count the water, the grain, the hands. Then I count what each of them is worth to the others.",
      "Most days there's no clever plan. Most days the plan is: nobody dies."] },
    { label: 'What would you do about the water?', lines: {
      base: ["Hold the well. Ration it. Wait for the ground to give us something we can use.", "Hope is not a plan. But a ration is."],
      pumpTaken: ["You stripped the pump. Bold. I'd have asked first, but I can't fault the result if it works.", "If the well fails and nothing replaces it, that is on all of us, not just you."],
      afterWater: ["It changes the arithmetic. It changes everything.", "Give me a day. I have to rebuild every number I trusted."] } },
    { label: 'The others', lines: [
      "Twelve people, twelve stubborn instincts. If I get them moving in one direction, I've done my job.",
      "We're not a council. We're a family that argues in public."] }
  ],

  azania: [
    { label: 'What does integration mean?', lines: [
      "I make the pieces fit. Tano's water, Zuri's power, Bokang's metal. Alone they're hobbies. Together, a valley.",
      "It's quiet work. Nobody notices until it stops.",
      "I'm also the one who calls the meetings. I'm not popular."] },
    { label: 'Are you afraid?', lines: {
      base: ["Of what? The dust? The dry? No. I'm afraid of us deciding to stop trying."],
      afterReturn: ["Of what you might have woken up. I won't pretend otherwise.", "But I'd rather know than keep sweeping around it."],
      afterWater: ["Now? A little. Not of the water. Of what we'll want next."] } },
    { label: 'Who are the twelve?', lines: [
      "The ones who stayed and learned something useful. That's all.",
      "I've heard what the old people said about us. I don't plan to wear a legend. I have work to do."] }
  ],

  elder: [
    { label: 'How long has the channel been dry?', lines: [
      "Longer than I've been alive. My mother said her mother remembered it running.",
      "She said it sounded like a crowd, far away, always about to arrive."] },
    { label: 'Who are you?', lines: [
      "I'm what's left of the people who remember arguing about whether the water would come back.",
      "We lost that argument for a long time. I'm not sure we lost it for good."] }
  ]
};
