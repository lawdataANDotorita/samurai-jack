# Generates the Walk On pages (except index.html) from one place, so every page shares the same head.
import os, sys, html

OUT = sys.argv[1]

FONTS = "https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,700..900;1,9..144,900&family=IBM+Plex+Mono:wght@400;700&family=Public+Sans:wght@400;700&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,700;1,8..60,400&display=swap"
ICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%23fbce51'/%3E%3Ccircle cx='16' cy='16' r='9' fill='%23c8323c' stroke='%23141414' stroke-width='2.5'/%3E%3C/svg%3E"


def page(path, title, desc, page_key, root, body, body_class=""):
    cls = f' class="{body_class}"' if body_class else ""
    doc = f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{title}</title>
  <meta name="description" content="{html.escape(desc)}">
  <meta name="theme-color" content="#ffffff">
  <link rel="icon" href="{ICON}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="{FONTS}" rel="stylesheet">
  <link rel="stylesheet" href="{root}css/tokens.css">
  <link rel="stylesheet" href="{root}css/site.css">
  <script>document.documentElement.classList.add('js')</script>
</head>
<body data-page="{page_key}" data-root="{root}"{cls}>
  <div data-topbar></div>
{body}
  <div data-footbar></div>
  <script src="{root}js/scene.js"></script>
  <script src="{root}js/site.js"></script>
</body>
</html>
"""
    full = os.path.join(OUT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w", encoding="utf-8", newline="\n") as f:
        f.write(doc)


def paras(text, extra=""):
    out = []
    for i, p in enumerate([p.strip() for p in text.strip().split("\n\n") if p.strip()]):
        if p == "·":
            out.append('<p class="beat reveal" aria-hidden="true">·</p>')
        else:
            out.append(f'<p class="reveal">{p}</p>')
    return "\n          ".join(out)


# ---------------------------------------------------------------- chapters
FIELD = {"canyon": "mustard", "neon": "blue", "marsh": "green", "bamboo": "orange", "ash": "steel",
         "silence": "linen", "road": "red", "dusk": "pink"}
TILT = ["-1.5deg", "1.2deg", "-0.8deg", "1.6deg", "-1.2deg", "0.6deg", "-1.8deg"]
STAGE_NAMES = {
    "canyon": ("Canyon of Old Bones", "II"),
    "neon": ("The Neon Hive", "III"),
    "marsh": ("Marsh of Whispers", "IV"),
    "bamboo": ("The Bamboo Sea", "I"),
    "ash": ("Temple of Falling Ash", "V"),
}

CH = [
    dict(n="I", slug="01-greed", title="Greed", face="Wanting more", choice="Not taking", scene="canyon",
         essence="The hand that stays open.",
         encounter="""
A village at the edge of the canyon. The well is dry. A man sells water from a cart: one cup for a day's work.

The Wanderer has coin. He also has a sword, and the man's two guards are mostly boys. He could take the cart. Nobody would stop him. Half the village would cheer.

He buys one cup. He gives it to the girl at the back of the line.

Then he walks into the canyon to find out where the water went.""",
         face_text="""
Greed rarely looks like a dragon asleep on gold. It looks like a second helping when you are already full. Another purchase, another title, another hour of being right in an argument that ended an hour ago.

It looks reasonable. Everyone around you is doing it.

The trick of greed is that it dresses as fairness: <em>I deserve this.</em> Sometimes you do. That is not the question. The question is what it costs the person beside you, and what it does to your hands to keep them closed.""",
         cut="The hand that grabs cannot hold anything else.",
         choice_text="""
Not taking. Not as a vow, not as a performance. Just noticing the reach before it finishes, and asking: is this mine?

It costs him. He walks into the canyon thirsty. The canyon does not reward him for it. There is no medal for the cup you did not drink.

That is the point. If there were a reward, it would only be one more thing to want.""",
         carry="Keep the hand open. It is lighter that way."),
    dict(n="II", slug="02-fanaticism", title="Fanaticism", face="Certainty that kills", choice="Staying with doubt", scene="neon",
         essence="Doubt is room for the truth.",
         encounter="""
A city that never turns its lights off. On every wall, the same face, the same promise: one more push and the world will be clean.

A crowd has surrounded a man who said the wrong thing. They are not cruel people. They are sure. That is worse.

The Wanderer steps between them. He does not argue with the slogan. He asks the first man in the crowd his name. Then the second. Then the third.

A crowd cannot answer to a name. It breaks back into people, and people go home.""",
         face_text="""
Fanaticism is certainty that has stopped listening. It is the feeling of being completely, comfortably right, and it may be the most pleasant feeling there is. That is why it spreads.

You know it from the inside: the room where everyone agrees, the cause that explains everything, the enemy who is entirely to blame.

It never feels like fanaticism. It feels like clarity.""",
         cut="When you are sure enough to hurt someone, stop. Look again.",
         choice_text="""
Staying with doubt. Not doubt as paralysis: the Wanderer still acts, still draws the sword when he must. Doubt as a door left open in the house of what he believes.

It costs him belonging. The sure ones have each other. The one who doubts walks alone more often.

He accepts the trade. Better a lonely road than a crowded wrong one.""",
         carry="Doubt is not weakness. It is room for the truth to get in."),
    dict(n="III", slug="03-ignorance", title="Ignorance", face="The closed mind", choice="Learning, even after fifty years", scene="marsh",
         essence="Fifty years on the road, and still a student.",
         encounter="""
The marsh whispers in voices he almost knows. An old man poling a raft through the reeds offers to carry him across.

The Wanderer has crossed a hundred marshes. He says no, thank you.

Within the hour he is sinking, waist deep, the water very still around him.

The old man comes back. He says nothing. He holds out the pole. On the raft, he shows the Wanderer where the ground lies: the colour of the reeds, the stillness that means mud and the ripple that means stone.

Fifty years on the road, and the Wanderer is a student again.""",
         face_text="""
Ignorance is not the absence of knowledge. Everyone lacks most of it. Ignorance is the closed door: <em>I already know this. I have done this before. I know this kind of person.</em>

The cruel part is that it grows with experience. The longer you walk, the more you believe the road owes you its secrets.""",
         cut="Experience is a lamp. It can also be a blindfold.",
         choice_text="""
Learning, even after fifty years. Saying <em>I did not know that</em> out loud, to a stranger, without shame.

It costs pride, and pride is expensive to lose, because we paid so much for it.

The Wanderer thanks the old man, asks his name, and stays for tea. It is a name he will remember longer than the marsh.""",
         carry="Every road can still teach you. Let it."),
    dict(n="IV", slug="04-desire", title="Desire", face="Being pulled", choice="Seeing it without being dragged", scene="bamboo",
         essence="See the current. Don't become it.",
         encounter="""
The bamboo moves like water in the evening wind. In a clearing there is a house with warm light, a meal on the table, and someone who looks at him the way no one has in years.

Stay, the house says. You have walked enough.

Part of him is already sitting down.

He stands in the doorway for a long time. Then he thanks them, and means it, and walks back into the bamboo.""",
         face_text="""
Desire is not the enemy. It is the current. The trouble is not that we want. The trouble is being dragged: the way a screen pulls the hand, the way a craving narrates itself as a need.

You know the feeling of watching yourself reach for something you decided, an hour ago, not to reach for.""",
         cut="See the current. You do not have to become it.",
         choice_text="""
Seeing it without being dragged. He does not pretend he doesn't want the house. Pretending is only another way of being pulled.

He feels the whole pull, names it, and lets it pass through him like wind through the stalks.

It costs him the house. That is a real cost. This chapter will not pretend otherwise.""",
         carry="Want it fully. Then choose."),
    dict(n="V", slug="05-malice", title="Malice", face="Cruelty", choice="Not becoming what you fight", scene="ash",
         essence="Fight the cruelty. Don't inherit it.",
         encounter="""
Ash falls on the temple like snow that never melts. The man who burned it sits on the steps, waiting. He wants the fight. He wants to be hated. Hate is the only thing he has left to give.

The Wanderer wins. The blade is at the man's throat. Everyone who died here is watching.

He sheathes the sword.

Not out of mercy, exactly. Out of refusal. He will not let this man decide what he becomes.""",
         face_text="""
Malice is cruelty that enjoys itself. You meet small versions of it every day: the sentence written to wound, the joke at someone's expense, the warm satisfaction of watching an enemy fall.

And the worst part: the moment you meet it, it offers you the same pleasure back. Revenge feels like justice. It wears the same clothes.""",
         cut="Fight the cruelty. Do not inherit it.",
         choice_text="""
Not becoming what you fight. He still fights. Cruelty is still cruelty, and stopping it still matters. But the line he will not cross is inside him, not outside.

It costs him the clean ending. The man walks away alive, and the story feels unfinished.

The Wanderer walks on with an unfinished story. That is most stories.""",
         carry="Cut the cruelty, not your own heart."),
    dict(n="VI", slug="06-the-lost-sword", title="The Lost Sword", face="Despair, the ghosts of yourself", choice="Sobering up: returning without force", scene="silence",
         essence="No sword. Only the next breath.",
         encounter="""
There is no landscape here.

One morning the sword is gone. He does not know when he lost it. In the marsh, maybe. Maybe years ago.

·

Without it he is only a man on a road, and the road is very long.

He sits down.

For a long time, he does not get up.

·

Around him, the ghosts of who he used to be. The young one, who was sure. The one who had a home. The one who still believed it would end.""",
         face_text="""
Despair is the face of Aku that wears your own face.

It does not attack. It agrees with you. <em>Yes, you failed. Yes, it is too late. Sit a little longer.</em>

It is the most dangerous chapter, because nothing happens in it. Days pass. Then years.""",
         cut="You don't climb out of despair. You sober up, one breath at a time.",
         choice_text="""
Sobering up. Returning without force.

Not a heroic leap. Not a montage. He stands because standing is the next thing, and this moment owes no one. He walks because his feet are already pointing somewhere.

·

The sword does not come back because he earned it. It comes back because he kept walking, and one day his hand was open enough to hold it.

That is the heart of this whole manifesto. Not the victory.

The return.""",
         carry="You don't need the sword to take the next step."),
    dict(n="VII", slug="07-walk-on", title="Walk On", face="Aku is still here", choice="The next step", scene="road",
         essence="He is still here. So are you.",
         encounter="""
Morning. A new road.

The bamboo, the canyon, the city, the marsh, the ash: all of them behind him now. And all of them, he knows, somewhere ahead again.

Far off, the smoke of a village. There will be a new face of Aku there. There always is.

He tightens his sash and walks toward it, not hurrying.""",
         face_text="""
Aku is still here. That is the ending. Not a twist: the premise.

Greed will be in the news tomorrow. Certainty in the next argument. Desire in the next notification. Cruelty in the next comment.

The story we were told is that the hero wins and the evil ends. The story we live is longer.""",
         cut="The victory is not that evil ends. It's that it doesn't get to decide who you are.",
         choice_text="""
The next step. That is all.

Not the whole road; nobody can carry that. Only the next encounter, met with an open hand, a little doubt, a student's eyes, a clear view of the current, and a heart that refuses to inherit cruelty.

And when you fall, the return.

·

Aku never dies.

You walk on anyway.""",
         carry="The next step. Then the next."),
]

for i, c in enumerate(CH):
    root = "../"
    quiet = c["scene"] == "silence"
    # hero subtitle
    if c["scene"] in STAGE_NAMES:
        sname, snum = STAGE_NAMES[c["scene"]]
        bar = f'<p class="sub" style="margin:0">Chapter {c["n"]} <b>·</b> {sname}</p>'
        stage_block = (f'<a class="matched" href="{root}dojo/wandering-blade.html"><small>Play the matching stage</small>'
                       f'<strong>{sname}</strong><p>Chapter {snum} of The Wandering Blade.</p><span class="play btn">Play The Wandering Blade <span class="arrow" aria-hidden="true">→</span></span></a>')
    elif quiet:
        bar = f'<p class="sub" style="margin:0">Chapter {c["n"]} <b>·</b> no landscape</p>'
        stage_block = ('<div class="matched"><small>Matching stage</small><strong>None</strong>'
                       '<p>This chapter has no game. It is a page of silence.</p></div>')
    else:
        bar = f'<p class="sub" style="margin:0">Chapter {c["n"]} <b>·</b> all five lands, seen from the road</p>'
        stage_block = (f'<a class="matched" href="{root}dojo.html"><small>Play every stage</small>'
                       f'<strong>The Dojo</strong><p>Four trials in the Wanderer’s world.</p><span class="play btn">Enter the Dojo <span class="arrow" aria-hidden="true">→</span></span></a>')

    if i + 1 < len(CH):
        nx = CH[i + 1]
        walk = (f'<a class="walk" href="{nx["slug"]}.html"><small>Walk on · Chapter {nx["n"]}</small>'
                f'<strong>{nx["title"]} <span class="arrow" aria-hidden="true">→</span></strong><em>{nx["essence"]}</em></a>')
    else:
        walk = (f'<a class="walk" href="{root}the-way.html"><small>The road begins again</small>'
                f'<strong>The Way <span class="arrow" aria-hidden="true">→</span></strong><em>Back to the first chapter.</em></a>')

    label = {"silence": "An empty cream page. A thin horizon line. A small figure stands still, head bowed, without his sword.",
             "road": "The five lands pass one after another while the Wanderer keeps walking."}.get(
        c["scene"], f'{STAGE_NAMES.get(c["scene"], ("",))[0]}: flat-colour landscape, the Wanderer small, walking.')

    silence = '\n        <div class="silence" aria-hidden="true"></div>' if quiet else ""
    body = f"""  <main id="main" class="story field-{FIELD[c['scene']]}">
    <header class="story-head wrap">
      <div class="story-meta reveal"><span class="tag">#{c['n']}</span><span class="draft">Draft text</span></div>
      <h1 class="story-title reveal d1"><span class="sr-only">Chapter {c['n']}: </span>{c['title']}</h1>
      <p class="face reveal d2">The face of Aku: {c['face'].lower() if not c['face'].startswith('Aku') else c['face']}</p>
    </header>

    <div class="split">
      <figure class="stage-panel" aria-label="Establishing shot">
        <div class="stage-field field-box" data-step="0">
          <div class="pic"><div class="scene" data-scene="{c['scene']}" data-label="{label}"{' data-figure-x=".3"' if quiet else ''}></div></div>
          <button class="pause" type="button" data-pause aria-pressed="false"><span class="label">Pause</span></button>
        </div>
        <figcaption class="stage-cap">{bar}<span class="step-name" aria-hidden="true">The encounter</span></figcaption>
      </figure>

      <div class="story-col">
        <article class="prose" aria-label="{c['title']}">{silence}
          <section data-step="0" data-step-name="The encounter">
            <h2>The encounter</h2>
          {paras(c['encounter'])}
          </section>
          <section data-step="1" data-step-name="The face">
            <h2>The face</h2>
          {paras(c['face_text'])}
          </section>
        </article>

        <blockquote class="cut" data-step="2" data-step-name="The face"><p>{c['cut']}</p></blockquote>

        <article class="prose" aria-label="The choice">
          <section data-step="3" data-step-name="The choice">
            <h2>The choice: {c['choice'].split(':')[0].lower()}</h2>
          {paras(c['choice_text'])}
          </section>{silence}
        </article>

        <aside class="carry" aria-label="One line to carry" data-step="4" data-step-name="One line to carry">
          <div class="rule reveal"></div>
          <p class="eyebrow reveal">One line to carry</p>
          <p class="line reveal d1">{c['carry']}</p>
        </aside>
      </div>
    </div>

    <nav class="next" aria-label="Continue">
      {walk}
      {stage_block}
    </nav>
  </main>"""
    page(f"way/{c['slug']}.html", f"{c['n']}. {c['title']} — Walk On",
         f"Chapter {c['n']} of The Way: {c['title']}. {c['essence']}", "way", root, body,
         "story-page quiet" if quiet else "story-page")

# ---------------------------------------------------------------- The Way
tiles = []
rows = []
for i, c in enumerate(CH):
    heart = c["scene"] == "silence"
    badge = '<span class="badge sticker">The heart</span>' if heart else ""
    extra = ' data-figure-x=".42"' if c["scene"] in ("silence",) else ""
    stage = STAGE_NAMES.get(c["scene"], ("A page of silence" if heart else "All five, from the road",))[0]
    tiles.append(f"""        <a class="tile{' heart' if heart else ''} reveal" href="way/{c['slug']}.html">
          <div class="tile-meta"><span class="tag">#{c['n']}</span><span class="label">{stage}</span></div>
          <div class="tile-thumb field-box field-{FIELD[c['scene']]}"><div class="pic" style="--tilt:{TILT[i % len(TILT)]}"><div class="scene" data-scene="{c['scene']}" data-particles="off" data-figure-scale="{'.5' if heart else '.75'}"{extra}></div></div>{badge}</div>
          <h2 class="tile-title">{c['title']}</h2>
          <p class="tile-sum">{c['essence']}</p>
          <p class="tile-face">{c['face']}</p>
        </a>""")
    rows.append(f"""        <li><a href="way/{c['slug']}.html"><span class="n">#{c['n']}</span><span class="t">{c['title']}</span><span class="c">{c['choice']}</span><span class="s">{stage}</span></a></li>""")

way_body = f"""  <main id="main">
    <section class="intro wrap field-yellow">
      <p class="eyebrow reveal">A manifesto in seven episodes</p>
      <h1 class="display reveal d1">The Way</h1>
      <p class="lede reveal d2">Not rules. Encounters. Each chapter meets one face of Aku, and the choice the Wanderer makes in front of it. It ends with the fall and the return, which is the heart of the whole thing. Read in order, or don't.</p>
    </section>

    <section class="hub-grid wrap" aria-label="The chapters">
      <div class="grid">
{chr(10).join(tiles)}
      </div>
    </section>

    <section class="ways-table wrap field-pink" aria-labelledby="index-title">
      <p class="eyebrow" id="index-title">Index</p>
      <ol>
{chr(10).join(rows)}
      </ol>
    </section>
  </main>"""
page("the-way.html", "The Way — Walk On", "A manifesto in seven episodes: each one face of Aku, and the choice in front of it.", "way", "", way_body)

# ---------------------------------------------------------------- games
CONTROLS = {
    "walk": [("Move", "<kbd>A</kbd> <kbd>D</kbd> or <kbd>←</kbd> <kbd>→</kbd>"), ("Jump", "<kbd>W</kbd> <kbd>↑</kbd> <kbd>Space</kbd>"),
             ("Slash", "<kbd>J</kbd> or <kbd>X</kbd>"), ("Block", "<kbd>K</kbd> or <kbd>C</kbd>"),
             ("Focus (slow time)", "<kbd>Shift</kbd> or <kbd>L</kbd>"), ("Pause / mute", "<kbd>P</kbd> <kbd>Esc</kbd> / <kbd>M</kbd>")],
    "hunt": [("Move", "<kbd>A</kbd> <kbd>D</kbd> or <kbd>←</kbd> <kbd>→</kbd>"), ("Jump", "<kbd>W</kbd> <kbd>↑</kbd> <kbd>Space</kbd>"),
             ("Attack", "<kbd>J</kbd> or <kbd>X</kbd>"), ("Shoot", "<kbd>K</kbd> or <kbd>C</kbd>"),
             ("Special", "<kbd>Shift</kbd> or <kbd>L</kbd>"), ("Pause / mute", "<kbd>P</kbd> <kbd>Esc</kbd> / <kbd>M</kbd>")],
    "wake": [("Move, if there's a gap", "<kbd>←</kbd> <kbd>→</kbd> <kbd>↑</kbd> <kbd>↓</kbd> or <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd>"), ("Fire", "<kbd>Space</kbd>"),
             ("Wake the sleeper you touch", "<kbd>E</kbd>"), ("Pause", "<kbd>P</kbd>"), ("Sound", "<kbd>M</kbd>")],
}
GAMES = [
    dict(slug="wandering-blade", folder="wandering-blade", title="The Wandering Blade", trial="Trial I · the one who walks",
         scene="bamboo", controls="walk", cls="", field="yellow", num="1",
         premise="Walk five lands as the Wanderer. Slash, block, slow time, and free the caged villagers.",
         ending="“the wanderer walks on”",
         way="The path, one encounter at a time.",
         note="""Every stage is one face of the world turned against you: the bamboo, the canyon, the city, the marsh, the ash. Each has its hunter.

The game never asks you to destroy the source. It asks you to get through this encounter, free whoever you can, and keep going.

When it ends, the last screen does not tell you that you won. It tells you that the wanderer walks on."""),
    dict(slug="hunted-blade", folder="hunted-blade", title="The Hunted Blade", trial="Trial II · the one who is hunted",
         scene="neon", controls="hunt", cls="", field="pink", num="2",
         premise="Switch sides. Play the hunters, and chase the Wanderer through the same five lands.",
         ending="“the Wanderer walks on, unbothered”",
         way="Evil never catches him, and never stops coming.",
         note="""Here you are the face of Aku. Huntress, brute, machine, hydra, shogun: you get to be all of them.

You will lose. Not because he is stronger, but because evil can only chase. It never arrives. And it never stops coming.

Notice how it feels to be the thing that keeps coming. Then notice him, at the end, unbothered."""),
    dict(slug="hunted-blade-mad", folder="hunted-blade-mad", title="The Hunted Blade: MAD Edition", trial="Trial III · the one who goes mad",
         scene="canyon", controls="hunt", cls=" mad", field="purple", num="3",
         premise="The same hunt, but the rules keep changing under your feet. Comic chaos.",
         ending="“the Wanderer walks on, sipping tea”",
         way="Equanimity inside the madness.",
         note="""The same hunt, except the world refuses to hold still. Rules flip. Physics jokes. Something is following him that should not be.

Chaos is loud, and funny, and exhausting. In the middle of it, someone is calmly drinking tea.

Equanimity is not the absence of madness. It is a quiet place inside it."""),
    dict(slug="wakeling", folder="wakeling", title="Wakeling", trial="Trial IV · the one who wakes",
         scene="marsh", controls="wake", cls="", field="steel", num="4",
         premise="Aku's river carries the people of the five lands, asleep in their boats. One of them has woken up. You. Fire on him from inside the crowd, and don't let him find out which one you are.",
         ending="“the sun comes up, and you walk on”",
         way="Awake among the sleepers.",
         note="""Every night Aku rises out of the river wearing one more face: greed, fanaticism, ignorance, desire, malice. The last face is despair, and it looks like yours.

You can't fight him from outside the crowd. You are one of the sleepers, and the sleepers are your cover. Fire too fast, follow him too closely or drift out of line, and his eye opens. Wake the ones beside you when you can. They won't give you away.

He never dies. Each night he sinks and comes back. What you win is not his end. It is the morning, and the fact that he didn't get to decide who you are."""),
]

cards = []
for g in GAMES:
    dl = "".join(f"<dt>{k}</dt><dd>{v}</dd>" for k, v in CONTROLS[g["controls"]][:5])
    cards.append(f"""      <article class="trial{g['cls']} reveal">
        <div class="tile-meta"><span class="tag">#{g['num']}</span><span class="label">{g['trial']}</span></div>
        <div class="tile-thumb field-box field-{g['field']}"><div class="pic pic-wide"><div class="scene" data-scene="{g['scene']}" data-seed="{g['slug']}" data-figure-scale=".8"></div></div></div>
        <h2 class="display">{g['title']}</h2>
        <p class="premise-line">{g['premise']}</p>
        <dl>{dl}</dl>
        <p class="ending">{g['ending']}</p>
        <a class="btn" href="dojo/{g['slug']}.html">Play <span class="arrow" aria-hidden="true">→</span><span class="sr-only"> {g['title']}</span></a>
      </article>""")

dojo_body = f"""  <main id="main">
    <section class="intro wrap field-pink">
      <p class="eyebrow reveal">Four trials in the same world</p>
      <h1 class="display reveal d1">The Dojo</h1>
      <p class="lede reveal d2">The one who walks. The one who is hunted. The one who goes mad. The one who wakes. Four games, one world, one ending: walk on.</p>
    </section>
    <section class="hub-grid wrap" aria-label="The four games">
      <div class="grid two">
{chr(10).join(cards)}
      </div>
    </section>
  </main>"""
page("dojo.html", "The Dojo — Walk On", "Four games, four trials in the Wanderer's world.", "dojo", "", dojo_body)

for g in GAMES:
    root = "../"
    rows = "".join(f"<tr><td>{k}</td><td>{v}</td></tr>" for k, v in CONTROLS[g["controls"]])
    body = f"""  <main id="main" class="field-{g['field']}">
    <div class="game-top wrap">
      <a href="{root}dojo.html">← The Dojo</a>
      <h1 class="display">{g['title']}</h1>
      <button class="fs btn" type="button" data-fullscreen>Full screen</button>
    </div>
    <div class="game-band field-box">
      <div class="stage">
        <span class="loading">Entering the dojo…</span>
        <iframe src="{root}games/{g['folder']}/index.html" title="{g['title']}, playable game" allow="fullscreen; autoplay" allowfullscreen></iframe>
      </div>
    </div>
    <section class="game-notes wrap">
      <div>
        <h2>What it says about the Way</h2>
        {''.join(f'<p>{p.strip()}</p>' for p in g['note'].strip().split(chr(10)+chr(10)))}
      </div>
      <div>
        <h2>Controls</h2>
        <table><tbody>{rows}</tbody></table>
        <p class="touch">On a touch screen the game shows its own on-screen buttons. Click the game once if the keys don't respond.</p>
      </div>
    </section>
  </main>"""
    page(f"dojo/{g['slug']}.html", f"{g['title']} — Walk On", f"{g['title']}: {g['premise']}", "dojo", root, body, "game-page")

# ---------------------------------------------------------------- About
about_body = """  <main id="main" class="about field-pink">
    <header class="story-head about-col">
      <div class="story-meta reveal"><span class="draft">Draft text</span></div>
      <h1 class="story-title reveal d1">Who walks here</h1>
      <p class="face reveal d2">About · the Wanderer and Shai</p>
    </header>
    <div class="about-col">
      <figure class="tile-thumb field-box" style="margin:0 0 2.5rem" aria-label="The Wanderer, small, on a road at dusk">
        <div class="pic" style="--tilt:-1deg"><div class="scene" data-scene="dusk" data-figure-x=".55" data-figure-scale=".6" data-seed="about"></div></div>
        <button class="pause" type="button" data-pause aria-pressed="false"><span class="label">Pause</span></button>
      </figure>
    <article class="prose">
      <p class="reveal">I'm Shai. I write, I read slowly, I play the piano, and I write code. Somewhere along the way I noticed I had been reading a cartoon as a philosophy for most of my life.</p>
      <p class="reveal">The cartoon is <em>Samurai Jack</em>: a man thrown into a future ruled by an evil he cannot get rid of. Every episode he meets it again, in a new shape. I watched it as a boy for the fights. I watch it now as a description of a life.</p>
      <p class="reveal">Because the evil never leaves. Not in the show, and not here. Greed, certainty, the closed mind, desire, cruelty: a daily supply. The question that stays with me isn't how to defeat it. It's how to keep walking without letting it decide who I am.</p>
      <p class="beat reveal" aria-hidden="true">·</p>
      <p class="reveal">The Wanderer is not Jack. He's my own character, a small figure in a blue gi with a red sash, who I built three games around. Every one of them ends the same way: he walks on.</p>
      <p class="reveal">This site is two roads. <a class="textlink" href="the-way.html">The Way</a> is a manifesto in seven episodes, still being written, starting with the chapter about losing the sword. <a class="textlink" href="dojo.html">The Dojo</a> is where the games live.</p>
      <p class="reveal">Nothing here is drawn from the show. No characters, no quotes. Only the idea, in my own words, and a world I made to carry it.</p>
      <p class="signature reveal">— Shai</p>
    </article>
    </div>
    <div class="silence" aria-hidden="true"></div>
  </main>"""
page("about.html", "About — Walk On", "Who made this and why: a writer, pianist and developer who finds a philosophy in a cartoon.", "about", "", about_body, "story-page")

print("ok")
