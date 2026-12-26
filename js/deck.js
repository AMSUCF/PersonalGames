/* ============================================================
   deck.js  (PER DECK — the talk itself)
   Personal Games? — Distant Coding and the Future of Procedural
   Authorship — Anastasia Salter

   A talk in eight tools. Each section is an authoring tool's
   own screen (rooms.js / rooms2.js), and the narration box is
   restyled as the place that tool keeps its words (theme.css).

   Two channels:
     dialogue  the few words on screen. In each tool's first
               scene they are written in that tool's own
               language, so the syntax itself drifts from
               FORWARD 44 toward plain prose across the talk.
     notes     what to say. Presenter window only (press N).
   `cue` fires one named set piece per step in the room.
   ============================================================ */

const DECK = {
  title: 'Personal Games?',
  short: 'PERSONAL GAMES?',
  speaker: '',
  guide: 'author',               // the author appears as an NPC, redrawn per tool; the roaming guide stays hidden
  layout: { world: { w: 320, h: 180 }, narration: 'window' },
  entry: 'none',
  counter: '{n}/{total}',
  transition: 'fade',
  transitionMs: 420,
  talkMinutes: 20,
  typeSpeed: 3,
  zone: { x: 240, y: 70, w: 800, h: 450 },
  frames: { image: 'monitor', quote: 'panel' },
  startPrompt: 'PRESS ANY KEY',
  hoverDefault: '',
};

const SECTIONS = [
  { id: 'open', label: 'START', name: 'EIGHT TOOLS' },
  { id: 'y1967', label: '1967', name: 'LOGO' },
  { id: 'y1987', label: '1987', name: 'HYPERCARD' },
  { id: 'y1996', label: '1996', name: 'FLASH' },
  { id: 'y1997', label: '1997', name: 'ADVENTURE GAME STUDIO' },
  { id: 'y2006', label: '2006', name: 'INFORM 7' },
  { id: 'y2009', label: '2009', name: 'TWINE' },
  { id: 'y2017', label: '2017', name: 'BITSY' },
  { id: 'y2025', label: '2025', name: 'AGENTS' },
  { id: 'next', label: 'NEXT', name: 'PERSONAL GAMES' },
];

const SCENES = [

  // ------------------------------------------------------------ opening
  { // 0 — title: the eight tools, still dark
    section: 'open', room: 'quilt', title: true,
    panel: { type: 'title', kicker: 'A TALK IN EIGHT TOOLS', title: 'Personal Games?',
      sub: 'Distant Coding and the Future of Procedural Authorship',
      byline: '<strong>Anastasia Salter</strong><br>University of Central Florida', box: { x: 250, y: 150, w: 780 } },
    dialogue: 'Eight tools that promised you would not have to be a programmer.',
    notes: 'One name up there. Mine. But nobody makes a game alone. Whole communities build and maintain the tools that shape it. I’ve been asking since my dissertation how we hear a creative voice of one in all that collective work.\n\nI directed a coding agent to make this deck. Whose code, tutorials, and forum posts helped train the model? Agentic AI makes those contributions even harder to see. Let’s look at eight tools and the people behind them.',
  },
  { // 1 — the framing: HyperCard, Flash, Twine light up, then the rest
    section: 'open', room: 'quilt', cue: ['hc', 'three', 'all'],
    dialogue: [
      'Personal computing is a history of platforms that changed who gets to author code.',
      'HyperCard invited “hypermedia.” Flash opened web animation. Twine gave hypertext to writers.',
      'Each one moved the line between what you intend and what you have to implement.',
    ],
    notes: 'The history of truly “personal” computing is filled with platforms that have transformed the authorship of code. HyperCard invited creators to imagine “hypermedia” in the 1980s; Flash democratized web animation and interaction in the late 1990s; Twine expanded hypertext authorship for writers with no programming background in the 2010s. These are just a few of the no- and low-code tools that have shaped interactive media, including digital humanities and games.\n\nAgentic AI coding tools are a new inflection point in this trajectory: one that reconfigures the relationship between authorial intention and technical implementation. So before the agents: the tools.',
  },

  // ------------------------------------------------------------ 1967 · Logo
  { // 2 — a turtle, a square, and the first abstraction
    section: 'y1967', room: 'logo', transition: 'crt', speaker: '?',
    cue: ['fd', 'square', 'repeat'],
    dialogue: ['FORWARD 44', 'RIGHT 90  FORWARD 44  RIGHT 90  FORWARD 44  RIGHT 90  FORWARD 44', 'REPEAT 4 [FORWARD 44 RIGHT 90]'],
    notes: 'Logo, 1967. This is the least English the screen will be today, so watch the syntax as we go: it is the through-line.\n\nThe promise was that the learner programs the computer rather than the other way around. The turtle is a body you can think with: to debug it, you walk the shape yourself.\n\nThird press: REPEAT. The first abstraction, and the square arrives all at once.',
  },
  { // 3 — define a word; a garden of them
    section: 'y1967', room: 'logo', speaker: '?',
    cue: ['flower', 'garden'],
    dialogue: ['TO FLOWER  REPEAT 36 [SQUARE RIGHT 10]  END', 'Teach the machine a new word, and the word is yours.'],
    notes: 'And then you define a word. TO FLOWER. The language grows toward the person using it.\n\nHold on to that: programming as a personal vocabulary. It is the oldest version of the promise every tool in this talk makes.',
  },

  // ------------------------------------------------------------ 1987 · HyperCard
  { // 4 — a stack, a button, a script that is nearly a sentence
    section: 'y1987', room: 'hypercard', transition: 'dissolve',
    cue: ['stack', 'button', 'flip'],
    npcs: [{ id: 'author1bit', x: 70, face: 1, enter: 'appear' }],
    dialogue: ['HyperCard, 1987: a stack of cards.', 'Draw a button. Anywhere you like.', 'on mouseUp\n  go to next card\nend mouseUp'],
    notes: 'HyperCard, 1987. No compiler, no project file: a stack of cards. You paint on a card, you draw a button where you want one.\n\nThird press: the script. On mouseUp, go to next card. It reads almost like a sentence, and people who would never have called themselves programmers wrote thousands of these.',
  },
  { // 5 — hypermedia: the web of cards
    section: 'y1987', room: 'hypercard', cue: 'web',
    npcs: [{ id: 'author1bit', x: 62, face: 1 }],
    dialogue: 'Hypermedia: every idea a card, every card one link from another.',
    notes: 'HyperCard invited creators to imagine “hypermedia.”\n\nIt is also our first clear ideological affordance. In HyperCard, every thought is a card. The tool has decided what an idea is shaped like before you have had it.',
  },

  // ------------------------------------------------------------ 1996 · Flash
  { // 6 — keyframes, tweens, a line of ActionScript
    section: 'y1996', room: 'flash', transition: 'wipe-right',
    cue: ['tween', 'shape'],
    npcs: [{ id: 'authorflat', x: 62, face: 1, enter: 'appear' }],
    dialogue: ['Flash, 1996: set two keyframes. The tool draws everything in between.', 'gotoAndPlay(1);'],
    notes: 'Flash was the subject of one of my books. A timeline, a stage, two keyframes, and the tool does the in-betweening for you. A motion tween, then a shape tween. A line of ActionScript when you need one.\n\nEverything is a frame, and I am a symbol with a registration point.',
  },
  { // 7 — the weird web
    section: 'y1996', room: 'flash', cue: 'weird',
    npcs: [{ id: 'authorflat', x: 62, face: 1 }],
    dialogue: 'A generation made things for the open web: experimental, messy, and weird.',
    notes: 'Flash empowered an entire generation of web creators, artists, and storytellers to build for the open web. In its heyday, Flash was amazing and messy. It tried to be too many things. But it enabled all sorts of really open, experimental authored works that are just fascinating and weird, by people nobody would have hired as programmers.',
  },
  { // 8 — the death of a platform, and Lawhead on what it means
    section: 'y1996', room: 'flash', cue: ['dead', 'dead'],
    panels: [{ type: 'quote', step: 1, box: { x: 150, y: 214, w: 980 },
      text: 'I feel like there’s a lot to learn from Flash. As an example of what technology enables for ‘the little people’, as an example of what it takes to destroy that and basically eradicate a huge portion of digital history, and as an example of how easy it is for something like that to just happen.',
      cite: '— Nathalie Lawhead, “A Short History of Flash &amp; the Forgotten Flash Website Movement”' }],
    dialogue: ['stop();', 'A proprietary platform, killed by another proprietary platform.'],
    notes: 'Then Apple refused to support it. We have lost libraries’ worth of animations and games and experiences and weird things as a result of a proprietary platform killing another proprietary platform.\n\nSecond press: Nathalie Lawhead, an essential Flash and digital artist, on what that means.\n\nThe history of Flash preservation is a reminder of the consequences of over-investing in any proprietary system, especially one that compiles and hides its source code. Remember this room. We are coming back to it.',
  },

  // ------------------------------------------------------------ 1997 · Adventure Game Studio
  { // 9 — a room, a walkable area, hotspots
    section: 'y1997', room: 'ags', transition: 'diamond',
    cue: ['room', 'walk', 'hotspot'],
    npcs: [{ id: 'author', x: 104, face: 1, enter: 'appear', step: 1, until: 1 }, { id: 'author', x: 262, face: 1, step: 2 }],
    dialogue: ['Adventure Game Studio, 1997: start with a room.', 'Paint where a character is allowed to walk.', 'Mark what can be looked at, opened, talked to.'],
    notes: 'I grew up on adventure games, and they were the subject of much of my graduate research. Those games inspired people to make not only their own games, but the tools that would let others control authorship.\n\nAdventure Game Studio was created as a tool where the goal was to allow people to focus on the story rather than the code. Look at what it hands you: rooms, characters, walkable areas, hotspots. The nouns of a genre, already built.',
  },
  { // 10 — thousands of rooms; still alive
    section: 'y1997', room: 'ags', cue: 'community',
    dialogue: 'Story over code. Never sold, sustained by its community, and still alive.',
    notes: 'It has enabled thousands of games and experiments and one-room games and personal projects. AGS has never cost money: it has always been a community-sustained tool. And as a result, Adventure Game Studio still lives now.\n\nHold that next to Flash.',
  },

  // ------------------------------------------------------------ 2006 · Inform 7
  { // 11 — sentences that make a world
    section: 'y2006', room: 'inform', transition: 'barn',
    cue: ['i1', 'i2', 'i3'],
    dialogue: [
      'The Study is a room.',
      'The Study is a room.\nThe Garden is east of the Study.',
      'The Study is a room.\nThe Garden is east of the Study.\nA philosophical robot is in the Garden.',
    ],
    notes: 'Inform 7 was previously one of the best-realized versions of natural language programming. It promised writers the ability to describe interactive worlds in something closer to prose than code.\n\nAnd it works: each sentence on the left page makes the world on the right. The robot is from my own demo game, Philosophical Robot.',
  },
  { // 12 — the Problem, and the one genre
    section: 'y2006', room: 'inform', cue: ['problem', 'genre'],
    dialogue: [
      'The Study is a room.\nThe Garden is east of the Study.\nA philosophical robot is in the Garden.\nThe robot wonders what it all means.',
      'Natural language programming, 2006. It reads like prose and compiles like code. And it makes exactly one genre.',
    ],
    notes: 'But it still required substantial clarity of syntax. It looks like you are writing sentences, but you have to follow a lot of rules. We considered putting Inform 7 in our book and did not, because students tend to hate it.\n\nSecond press: and it was focused on one genre of work, parser-based interactive fiction. A study, a garden, a prompt.',
  },

  // ------------------------------------------------------------ 2009 · Twine
  { // 13 — a passage, a link, a map
    section: 'y2009', room: 'twine', transition: 'checker',
    cue: ['start', 'link', 'web'],
    dialogue: [
      'You wake up in the archive.',
      'You wake up in the archive. <span class="lk">[[Open the door]]</span>',
      'Twine, 2009: two square brackets make a link. The story is the map.',
    ],
    notes: 'I happened to be in grad school with the person who would make a tool that would be essential to the same types of authors and creators who used Flash: Chris Klimas created Twine, a tool for the very form Coover thought would overthrow the novel.\n\nTwo square brackets make a link; a link makes a new passage. As a “low-code” tool, it lowers barriers so authors can focus on expression.',
  },
  { // 14 — one HTML file, and Klimas on who it was for
    section: 'y2009', room: 'twine', cue: ['publish', 'publish'],
    panels: [{ type: 'quote', step: 1, box: { x: 740, y: 70, w: 500 },
      text: 'I was studying interaction design, so Twine was my attempt to make something that would be friendly to people who were writers more than coders.',
      cite: '— Chris Klimas, interviewed for <em>Twining</em> (Salter and Moulthrop)' }],
    dialogue: ['It publishes as one HTML file, in the common languages of the web.', 'A tool made for writers, not coders.'],
    notes: 'Twine empowers individuals working outside of game studios and industry spaces to create, share, and control their own compelling stories and games. And it publishes as a single HTML file: the common languages of the web, which no one company controls.\n\nSecond press: Chris Klimas, from the interviews Stuart Moulthrop and I conducted for Twining. In a sense, agentic tools are the full realization of this sentence.',
  },

  // ------------------------------------------------------------ 2017 · Bitsy
  { // 15 — eight by eight
    section: 'y2017', room: 'bitsy', transition: 'pixelate',
    cue: ['draw', 'walk', 'talk'],
    dialogue: ['Bitsy, 2017: draw yourself, eight pixels by eight.', 'One room, sixteen tiles across. Three colors.', 'I’m a cat.'],
    notes: 'Bitsy, by Adam Le Doux, 2017. Eight-by-eight sprites, sixteen-by-sixteen rooms, three colors, and a dialog box. That is very nearly the whole tool.',
  },
  { // 16 — constraint as invitation
    section: 'y2017', room: 'bitsy', cue: 'palette',
    dialogue: 'A tool this small makes games this personal.',
    notes: 'Casual creators, in Kate Compton and Michael Mateas’s term: low-code tools like Twine, Tracery, Bitsy, and p5 that share the common languages of the web, invite remixing, include a layer of code, but put the creator’s expressive intention at the forefront.\n\nThe constraint is the invitation. Nobody is intimidated by sixty-four pixels.',
  },

  // ------------------------------------------------------------ the turn
  { // 17 — the same author, as each tool draws her
    section: 'y2017', room: 'lineup', transition: 'fade', place: 'THE AUTHOR, EIGHT WAYS',
    cue: ['line', 'afford', 'blank'],
    npcs: [{ id: 'author1bit', x: 62, face: 1, enter: 'appear' }, { id: 'authorflat', x: 101, face: 1, enter: 'appear' }, { id: 'author', x: 140, face: 1, enter: 'appear' }],
    dialogue: [
      'Every one of these tools drew its author in its own image.',
      'Tools carry ideological affordances. They shape what gets made, and by whom.',
      'And now: a tool with no canvas of its own.',
    ],
    notes: 'Line them up. Every tool redrew its author: as a turtle, a card, a symbol on a timeline, a character in a room, a noun, a passage, a tile.\n\nSecond press: each tool has a unit of thought, and you learn to think in it. Like Flash and Twine before them, agentic coding tools carry ideological affordances that shape what gets made and by whom. With these seven you could at least see the frame.\n\nThird press: and now a tool that appears to have no canvas of its own.',
  },

  // ------------------------------------------------------------ 2025 · agents
  { // 18 — what goes in, what comes out
    section: 'y2025', room: 'terminal', transition: 'crt', speaker: '>',
    cue: ['prompt', 'docs', 'build'],
    dialogue: [
      'a game about evading ocean monsters, which is to say, opening my inbox',
      'Claude Code and Codex, 2025: prompts, drafts, and documentation go in.',
      'A playable prototype comes out. Words become code.',
    ],
    notes: 'Agentic AI can be viewed as taking these platforms to a new extreme: a true “natural language programming,” where words become code.\n\nSecond press: and not one prompt. A combination of prompts, drafts, and other documentation from the author.\n\nThird press: and out of that language, fully interactive, iterative prototypes. This one is mine: The Unread Sea, a small game about evading ocean monsters, which is to say, opening your inbox.',
  },
  { // 19 — Willison's definition, as a loop
    section: 'y2025', room: 'terminal', speaker: '>', cue: 'loop',
    panels: [{ type: 'quote', box: { x: 40, y: 150, w: 590 }, text: 'An LLM agent runs tools in a loop to achieve a goal.', cite: '— Simon Willison (2025)' }],
    dialogue: 'Generative AI, given tools and put to a purpose.',
    notes: 'Simon Willison has defined agents simply. Agents are generative AI put to a purpose: read, write, run, check, and around again.\n\nThese loops work through collaboration and feedback, but can result in substantial lines of code, text, and interaction that no human has directly touched.',
  },
  { // 20 — close reading, distant reading, distant coding
    section: 'y2025', room: 'terminal', speaker: '>',
    cue: ['near', 'far', 'tree'],
    dialogue: [
      'Close reading: one line, every token.',
      'Distant reading: step back until the text becomes a pattern.',
      'Distant coding: “authoring computer programs without direct manipulation of the source code.”',
    ],
    notes: 'This is the framework I have developed with John Murray. It adapts the digital humanities distant reading framework to account for AI-assisted creative and scholarly production: the agentic humanities.\n\nFirst press: programming as we were taught it is close reading. One line, every character.\n\nSecond press: step back. The file becomes a texture, the project becomes a pattern.\n\nThird press: our definition (Murray and Salter, ICIDS 2025). You work with the code as you would a corpus: through its structure, its behavior, its tests.',
  },
  { // 21 — not vibe coding
    section: 'y2025', room: 'terminal', speaker: '>', cue: 'tree',
    dialogue: 'Not vibe coding. The author still reads, tests, judges, and says more.',
    notes: 'This is not “vibe coding,” which treats prompting as the only interface to a black box. Distant coding treats the prompt window as one of many tools for working through the code. The author remains actively engaged with code structure and computational thinking.\n\nCode literacy does not go away; it moves toward architecture, constraints, strategic debugging, and critical evaluation of what comes back. That one red leaf is the place where a person has to read, judge, and say more.',
  },

  // ------------------------------------------------------------ what's next
  { // 22 — the most predictable output, and what intention does to it
    section: 'next', room: 'outputs', transition: 'blinds',
    cue: ['same', 'shape'],
    dialogue: [
      'Left alone, an agent returns its most predictable output.',
      'Bring drafts, references, constraints, refusals. Intention is what makes it yours.',
    ],
    notes: 'Here is the danger, and it is the agent’s own ideological affordance. Left alone, it returns its most predictable output. You have all seen this website. This frame is harder to see than a card or a timeline, because it is the center of the training data.\n\nSecond press: the answer is intention. Say more; bring more. Drafts, references, constraints, the things you refuse. Each of these is something I made, for someone, about something.',
  },
  { // 23 — Doctorow on communicative intent
    section: 'next', room: 'outputs', cue: 'shape',
    panels: [{ type: 'quote', box: { x: 160, y: 96, w: 960 },
      text: 'For someone to make good art with an AI, they will have to increase the quantum of human communicative intent in the AI’s output. That is, they will have to say more to the AI (obviously, they will also have to have something to say).',
      cite: '— Cory Doctorow, <em>The Reverse Centaur’s Guide to Life After AI</em> (2026), p. 103' }],
    dialogue: 'Separating code from design can leave more room for the author, not less.',
    notes: 'Cory Doctorow on where the human contribution is: intent. And you still have to have something to say.\n\nMy claim: the separation of code from design in agentic workflows can preserve and even enhance authorial intention when compared to previous low- and no-code tools. Those tools made you think in cards, frames, and passages. Here the design documents are yours, in your own language.',
  },
  { // 24 — personal games
    section: 'next', room: 'outputs', cue: 'shape', mood: 'gallery', place: 'PERSONAL GAMES',
    panels: [
      { type: 'image', src: 'images/two-memories.png', until: 0, box: { x: 250, y: 62, w: 780, h: 480 }, label: 'TWO MEMORIES OF MARK MARINO', href: 'https://amsucf.github.io/MarinoBday/',
        alt: 'A pixel-art birthday game: a row of small figures in straw hats stands on a stage under a banner reading HAPPY BIRTHDAY, MARK, with a framed photograph-style street scene above.' },
      { type: 'image', src: 'images/unread-sea.png', step: 1, until: 1, box: { x: 250, y: 62, w: 780, h: 480 }, label: 'THE UNREAD SEA',
        alt: 'Screenshot of The Unread Sea, a retro pixel game about an inbox imagined as an ocean of monsters.' },
      { type: 'image', src: 'images/shellf-life.png', step: 2, box: { x: 250, y: 62, w: 780, h: 480 }, label: 'SHELLF LIFE',
        alt: 'Screenshot of Shellf Life, a cozy browser game that teaches the Linux terminal through running a bookshop.' },
    ],
    dialogue: ['A birthday game, for an audience of one.', 'A game about my inbox.', 'A bookshop that teaches the terminal. None of these has a market.'],
    notes: 'Personal games. A birthday game for Mark Marino: an audience of one, and his friends.\n\nSecond press: The Unread Sea. You have 1,024 unread messages; some of the monsters are real.\n\nThird press: Shellf Life, a cozy game that teaches the Linux terminal by letting you run a magical bookstore.\n\nNone of these has a market. All of them are specific in ways no default would produce. (Open one live if there is time.)',
  },
  { // 25 — back to the dead timeline
    section: 'next', room: 'flash', transition: 'fade', cue: 'dead', place: 'FLASH · 1996 – 2020',
    dialogue: 'But an agent is a proprietary platform too. We know how that story can end.',
    notes: 'But remember this room. Agentic tools risk becoming another proprietary platform we overtrust. Right now they are being good to their users, and we have seen how that story ends.\n\nThe other half: agentic coding tools are also metatools. They work best when deployed toward making things that can replace proprietary platforms, on the open web, in files we keep.',
  },
  { // 26 — the critical maker's four verbs
    section: 'next', room: 'terminal', transition: 'crt', speaker: '>', cue: 'menu', place: 'WORKING CRITICALLY',
    panels: [{ type: 'list', heading: 'A critical maker&hellip;', box: { x: 360, y: 150, w: 560 },
      items: ['Rejects the tool', { text: 'Supplements the tool', step: 1 }, { text: 'Extends the tool', step: 2 }, { text: 'Critiques the tool', step: 3 }],
      after: '<p class="note">Johnson and Salter, <em>Critical Making in the Age of AI</em>, p. 10</p>' }],
    dialogue: ['/reject', '/supplement', '/extend', '/critique'],
    notes: 'From Critical Making in the Age of AI, with Emily Johnson: a critical maker rejects, supplements, extends, and critiques the tool. One press each.\n\nAll four, not one. That is what working critically with these tools looks like, and it is how you stay the author of what the agent builds.',
  },

  // ------------------------------------------------------------ ending
  { // 27 — the quilt, lit and stitched
    section: 'next', room: 'quilt', transition: 'dissolve', cue: 'end', place: 'THANK YOU',
    panels: [{ type: 'links', heading: 'Thank you', box: { x: 330, y: 170, w: 620 },
      items: [
        { text: 'anastasiasalter.net/DistantCoding', url: 'https://anastasiasalter.net/DistantCoding/', note: 'distant coding' },
        { text: 'anastasiasalter.net/HumanitiesAI', url: 'https://anastasiasalter.net/HumanitiesAI/', note: 'course' },
        { text: 'amsucf.github.io/MarinoBday', url: 'https://amsucf.github.io/MarinoBday/', note: 'a personal game' },
      ] }],
    dialogue: 'Shape the agent. Direct it. Do not settle for its most predictable output.',
    notes: 'Foregrounding intention and working critically with these new tools can enable a new generation of personal games and interactive narratives. The future of creative code can involve shaping and directing agentic AI rather than relying on its most predictable outputs.\n\nThank you.',
  },
];

// The roaming guide is never shown: the author is cast per scene instead, redrawn by each tool.
SCENES.forEach((s) => { if (s.guide === undefined) s.guide = false; });
