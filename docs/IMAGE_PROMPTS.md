# Image prompts

Every screen already works without images (CSS gradients and emoji). Add a file to `public/images` and the site
uses it automatically. Restart `npm run dev` or rebuild after adding files, because the file list is read when the
server starts.

**Rules for every image**
- Original stylized art. It must not copy official Rockstar artwork, logos, or the real game characters' faces.
- **No text** anywhere: no letters, signs, logos or watermarks.
- Save portraits as `.png` or `.jpg`. The share/OG card can't read `.webp`.
- Backgrounds can be `.jpg`, `.png` or `.webp`. Keep each file under ~400 KB if you can.

**Layout tips**
- **Backgrounds:** text sits on top of them under a dark gradient, so keep the middle and bottom fairly calm.
- **Portraits:** the tile is cropped to a slanted 4:5 card, so keep the subject centred, waist-up, with some space
  around the head.

## Backgrounds (1920×1080, 16:9)

| File | Used on |
|---|---|
| `public/images/bg/title.jpg` | Title screen |
| `public/images/bg/quiz.jpg` | Question ("mission") screens |
| `public/images/bg/passed.jpg` | Result screen and shared `/r/[id]` page |
| `public/images/loading/sa.jpg` | Loading screen, San Andreas era |
| `public/images/loading/vc.jpg` | Loading screen, Vice City era |
| `public/images/loading/iv.jpg` | Loading screen, GTA IV era |
| `public/images/loading/v.jpg` | Loading screen, GTA V era |
| `public/images/loading/vi.jpg` | Loading screen, GTA VI era |

**bg/title.jpg**
```
Wide 16:9 painted video-game loading-screen poster of a neon coastal city at sunset, hot pink to orange to violet sky, big low sun, palm tree silhouettes, teal ocean in the foreground, pastel art-deco buildings, heavy film grain, bold graphic shading, sun-bleached colours, calm empty space in the centre and bottom, original stylized art, no text, no logos, no people
```

**bg/quiz.jpg**
```
Wide 16:9 painted video-game poster of a long causeway bridge over teal water at dusk, deep violet sky, distant neon city skyline, light trails from passing cars, moody and quiet, heavy film grain, muted so text can sit on top, original stylized art, no text, no logos, no people
```

**bg/passed.jpg**
```
Wide 16:9 painted video-game poster of a rooftop terrace overlooking a beach city at golden hour, strong sun flare, warm gold, pink and orange sky, palm trees, triumphant celebratory mood, heavy film grain, simple darker lower half, original stylized art, no text, no logos, no people
```

**loading/sa.jpg**
```
Wide 16:9 painted video-game loading-screen poster of a 1990s West Coast neighbourhood street, small houses with chain-link fences, lowrider cars, telephone wires, green and gold sunset sky with orange haze, warm nostalgic mood, heavy film grain, original stylized art, no text, no logos, no people
```

**loading/vc.jpg**
```
Wide 16:9 painted video-game loading-screen poster of a 1980s Miami-style beach strip at night, art-deco hotels with neon pink and teal lighting, palm trees, sports car parked on the boulevard, synthwave atmosphere, heavy film grain, original stylized art, no text, no readable signs, no logos, no people
```

**loading/iv.jpg**
```
Wide 16:9 painted video-game loading-screen poster of a grey East Coast harbour city, steel bridges, brick tenements, overcast blue-grey sky, wet streets with amber streetlights, gritty and desaturated, heavy film grain, original stylized art, no text, no logos, no people
```

**loading/v.jpg**
```
Wide 16:9 painted video-game loading-screen poster of sunny Los Angeles-style hills above a sprawling city, winding freeway, bright orange late-afternoon sky, teal shadows, palm trees, dry golden grass, heavy film grain, original stylized art, no text, no logos, no people
```

**loading/vi.jpg**
```
Wide 16:9 painted video-game loading-screen poster where a Florida swamp meets a neon city at sunset, airboat on still water, mangroves, pastel pink and purple sky, glowing skyline in the distance, dreamy sun-bleached colours, heavy film grain, original stylized art, no text, no logos, no people
```

## Character portraits (800×1000, 4:5)

Used for the roster tile on the title screen, the result card, and the share/OG card. Save each one as
`public/images/characters/<id>.png`.

Every prompt below already ends with the same safety line, so you can paste each one as is.

**jason.png**
```
Portrait 4:5, painted video-game loading-screen poster style: a calm man in his thirties wearing a baseball cap and plain t-shirt, leaning on an old muscle car at sunset, steady confident expression, pink and orange sky, waist-up, centred, bold graphic shading, film grain, original stylized character, not resembling any real person or existing game character, no text, no logos
```

**lucia.png**
```
Portrait 4:5, painted video-game loading-screen poster style: a confident woman with dark hair in a leather jacket standing in a motel doorway, city lights and pink neon behind her, sharp determined look, waist-up, centred, bold graphic shading, film grain, original stylized character, not resembling any real person or existing game character, no text, no logos
```

**getaway.png**
```
Portrait 4:5, painted video-game loading-screen poster style: a focused getaway driver in driving gloves gripping a steering wheel, neon reflections streaking across the windscreen at night, teal and pink light, waist-up, centred, bold graphic shading, film grain, original stylized character, not resembling any real person or existing game character, no text, no logos
```

**influencer.png**
```
Portrait 4:5, painted video-game loading-screen poster style: a stylish beach content creator in sunglasses filming a selfie with a phone on a rooftop at golden hour, pastel pink and gold sky, playful pose, waist-up, centred, bold graphic shading, film grain, original stylized character, not resembling any real person or existing game character, no text, no logos
```

**hustler.png**
```
Portrait 4:5, painted video-game loading-screen poster style: a young entrepreneur in a hoodie juggling three phones, standing beside a freshly painted car he is about to sell, sunny parking lot, confident grin, waist-up, centred, bold graphic shading, film grain, original stylized character, not resembling any real person or existing game character, no text, no logos
```

**gator.png**
```
Portrait 4:5, painted video-game loading-screen poster style: a bearded, sunburnt swamp local in a tank top and fishing hat sitting on an airboat, a friendly alligator resting beside the boat, mangroves and purple sunset, waist-up, centred, bold graphic shading, film grain, original stylized character, not resembling any real person or existing game character, no text, no logos
```

**cj.png**
```
Portrait 4:5, painted video-game loading-screen poster style: a young man in a white tank top and jeans standing with a BMX bike on a 1990s neighbourhood street, green and gold sunset, loyal determined expression, waist-up, centred, bold graphic shading, film grain, original stylized character, not resembling any real person or existing game character, no text, no logos
```

**bigsmoke.png**
```
Portrait 4:5, painted video-game loading-screen poster style: a big, smiling man in dark sunglasses and a green sweater holding a tray piled with fast food, 1990s street at sunset, warm green and orange light, slightly too friendly smile, waist-up, centred, bold graphic shading, film grain, original stylized character, not resembling any real person or existing game character, no text, no logos
```

**sweet.png**
```
Portrait 4:5, painted video-game loading-screen poster style: a serious older brother with a short beard, arms crossed, standing on the porch of a small family house, 1990s neighbourhood, green and gold evening light, protective stern look, waist-up, centred, bold graphic shading, film grain, original stylized character, not resembling any real person or existing game character, no text, no logos
```

**catalina.png**
```
Portrait 4:5, painted video-game loading-screen poster style: a fiery woman with long dark hair in a desert roadside diner, intense unpredictable stare, dusty orange light through the window, red and gold palette, waist-up, centred, bold graphic shading, film grain, original stylized character, not resembling any real person or existing game character, no text, no logos
```

**tommy.png**
```
Portrait 4:5, painted video-game loading-screen poster style: a sharp-jawed man in a loud tropical print shirt standing on a mansion balcony at sunset, 1980s Miami vibe, neon pink and teal sky, ambitious cold confidence, waist-up, centred, bold graphic shading, film grain, original stylized character, not resembling any real person or existing game character, no text, no logos
```

**lance.png**
```
Portrait 4:5, painted video-game loading-screen poster style: a flashy man in a white 1980s suit and gold chain posing in front of a glowing neon sign, pink and teal light, show-off attitude, waist-up, centred, bold graphic shading, film grain, original stylized character, not resembling any real person or existing game character, no text, no readable signs, no logos
```

**rosenberg.png**
```
Portrait 4:5, painted video-game loading-screen poster style: a nervous lawyer in a rumpled 1980s suit clutching a briefcase, sweating under pink neon in a hotel lobby, frantic eyes, teal shadows, waist-up, centred, bold graphic shading, film grain, original stylized character, not resembling any real person or existing game character, no text, no logos
```

**niko.png**
```
Portrait 4:5, painted video-game loading-screen poster style: a weary man with short dark hair in a worn track jacket standing by a grey harbour, overcast sky, cranes and a bridge behind him, haunted but calm look, desaturated blue and amber palette, waist-up, centred, bold graphic shading, film grain, original stylized character, not resembling any real person or existing game character, no text, no logos
```

**roman.png**
```
Portrait 4:5, painted video-game loading-screen poster style: a cheerful, slightly chubby man in a shiny tracksuit leaning on a yellow taxi, grey city street, arms open wide like he is promising paradise, amber streetlights, waist-up, centred, bold graphic shading, film grain, original stylized character, not resembling any real person or existing game character, no text, no logos
```

**jacob.png**
```
Portrait 4:5, painted video-game loading-screen poster style: a laid-back man with long locs and headphones sitting on a city stoop, relaxed knowing smile, overcast East Coast street, soft amber and green light, waist-up, centred, bold graphic shading, film grain, original stylized character, not resembling any real person or existing game character, no text, no logos
```

**michael.png**
```
Portrait 4:5, painted video-game loading-screen poster style: a restless middle-aged man in a polo shirt sitting by a mansion swimming pool with a drink, bored faraway look, sunny orange sky, teal water, waist-up, centred, bold graphic shading, film grain, original stylized character, not resembling any real person or existing game character, no text, no logos
```

**franklin.png**
```
Portrait 4:5, painted video-game loading-screen poster style: a young Black man in his mid-twenties with dark brown skin, a short fade haircut and a trimmed beard, wearing a plain olive bomber jacket over a white tee and a thin chain, leaning back against the open door of a dark green sports coupe parked on a hillside road at golden hour, one hand resting on the head of a large friendly dog sitting beside him, a hazy sprawling sun-drenched city and palm-lined freeway far below, calm, quietly ambitious expression looking slightly off-camera, warm orange sunlight on his face with deep teal shadows, low camera angle, waist-up, subject centred with space above the head, bold graphic cel shading, thick ink outlines, halftone and film grain texture, sun-bleached print colours, original stylized character, not resembling any real person or existing game character, no text, no logos, no licence plate text
```

**trevor.png**
```
Portrait 4:5, painted video-game loading-screen poster style: a wild-eyed, balding man in a stained t-shirt standing in a desert trailer park, an orange explosion glowing far behind him, chaotic grin, dusty orange and teal palette, waist-up, centred, bold graphic shading, film grain, original stylized character, not resembling any real person or existing game character, no text, no logos
```

**lester.png**
```
Portrait 4:5, painted video-game loading-screen poster style: a bespectacled mastermind in a cardigan sitting at six glowing computer monitors in a cluttered dim room, blueprints pinned on the wall, sharp calculating expression, teal screen light with warm orange lamp, waist-up, centred, bold graphic shading, film grain, original stylized character, not resembling any real person or existing game character, no text, no logos
```
