---
title: My website repaints itself
description: The painting on my home page changes with what I do on GitHub. I explain how I made it and what went wrong with the first ones.
date: '2026-12-21'
tags: [generative-art, creative-coding, ai, github]
interactive: true
---

My old website had *The Starry Night* on a white page, with "code is art" under it.

I chose that painting because my girlfriend loved it and we had seen an exhibition about it. I think a film about Van Gogh's life came out in that period too. And I like Caparezza, an Italian rapper who has a song called "Mica Van Gogh".

"Code is art" came to me before AI. I knew how to program, so code didn't look that complex to me, but for other people it was something very hard. I saw programmers a bit like artists or craftsmen at work.

Now, with AI, I think we have become more like the coaches of a team. Talent in a single field is still useful, but it's much easier to learn, to collaborate and to work with things that before seemed almost out of reach.

I still see code as an art. You can use it to create things that move people, like games, programs or images. I also see art in the code itself, in how libraries and frameworks fit together, and in how a simple line goes down through many layers until it becomes instructions for the processor.

I still like that idea, so I kept the page and the sentence. I replaced the painting with one that changes with what I do on GitHub.

## A new painting

Every evening a GitHub Action reads my GitHub activity. If it finds something new, it generates a new painting. It also makes one for some holidays, like Christmas or Halloween.

At first it read only my public activity, but most of my work is in private repositories, so now it counts that too. From those it takes what I did, when and in which language, for example three pushes in the evening in TypeScript. The names of the repositories never go to the models.

## From commits to a painting

You can't paint "two pushes and a pull request", so I wrote a list that converts the activity into objects. For a release I ask for something that leaves, for example a ship. For a merged pull request I ask for a bridge, or two paths that meet. Each language has its material, and for Rust I chose copper.

This is the entry for the merged pull requests:

```ts
{
  one: 'merged pull request',
  many: 'merged pull requests',
  idea: 'a joining',
  subjects: [
    'a bridge whose two halves meet',
    'two rivers of different colours that merge',
    // ...
  ],
  matches: event => isPull(event, 'merged'),
}
```

You can try it here. The drawing is a simple sketch, but the words below it come from the same list that my script uses.

::painting-sketch
::

This is a real one. It comes mostly from a release and some Rust code:

![A copper spaceship lifting off from a rocky moon, in front of the rings of a giant planet.](/gallery/2026-12-21-small.webp)

The ship is in space because that day the script picked the place at random. Now it proposes three places and the model chooses the one that fits best with what I did.

I use AI models in three steps, through OpenRouter. The first step writes the scene and the second paints it. I added the third later, to check the result, because in one of my first tests three paintings out of four were wrong. The night of the shooting stars had no shooting stars, and Halloween was in black and white. The captions were wrong too, because the model wrote them from my request without seeing the image.

Drag the line to compare the first paintings with the new ones:

::painting-comparison
::

In the meantime I also changed the prompt and the model that paints, so I can't say how much comes from the third step.

The third step looks at the painting, checks if you can understand the subject and writes the caption. If it rejects the painting, the script tries one more time and keeps the second one, even if it's rejected too, because I pay for every attempt.

This wasn't enough. In a later trial I asked for a copper lantern and I got a pot. The check approved it and wrote "copper lantern" in the caption:

![A copper pot with a small glass inside, on a stone wall in a snowy vineyard.](/articles/ai-generated-painting/copper-pot.webp)

I think it happened because I gave the model my request together with the image. Now it describes the painting without knowing what I asked for, then a second call compares the description with the request.

I tried the new check on the pot, the three bad paintings above and three good ones. It rejected the four bad ones, but also two of the good ones, so now it's too strict. For me it's fine, because the script keeps the second attempt anyway and a rejection only costs me another image. It's a small test and it can still make mistakes.

I also had a funny problem with gears. On the days without activity, if I mentioned software in the prompt, the model painted gears in the landscape. Now I don't mention it on those days.

## Too many rules

I also wanted something more epic, like the landscapes of Elden Ring or Game of Thrones. So I asked for something huge, something tiny next to it and a dramatic light, and it helped a lot.

Then I added a rule for every painting I didn't like, and some rules made the next ones worse. One asked for an object for each push, so with three pushes I got three ships that look copied and pasted:

![Three identical blue ships flying between the red walls of a canyon.](/articles/ai-generated-painting/three-ships.webp)

I removed the numbers and gave the model more freedom. Now the object in my list is only a starting point, and it has to belong to the place. I liked the new paintings more.

At the end I gave the same two requests to five models that paint, and I chose Muse Image 2. This one also comes from three pushes:

![A traveller on a stone bridge between white towers, above the clouds.](/articles/ai-generated-painting/traveller-bridge.webp)

In my last tests a painting cost about 2 cents, with the checks and the second attempts. With a new one every day it would be about 7 dollars a year.

## The rest of the page

The third step also chooses the colour of the links and some effects, like the snow in the [Christmas version](/?preview=christmas). I keep the old paintings in the [gallery](/gallery). If you open one, you see the home page with the colours of that day.

The site has no backend. I made it with Nuxt and I host it on GitHub Pages. The action saves the new image in the repository and publishes the site again.

You can find the code [on GitHub](https://github.com/tuttarealstep/tuttarealstep.github.io). If you want to do something similar, start from [`activity.ts`](https://github.com/tuttarealstep/tuttarealstep.github.io/blob/master/scripts/painting/activity.ts), the file with the list of objects.

*I wrote this article, its interactive parts and part of the code with the help of AI, starting from my notes and examples.*
