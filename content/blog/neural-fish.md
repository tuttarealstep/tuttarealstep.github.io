---
title: What the little fish learn
description: The fish on this site have a small neural network each. I tested if they learn, and with evolution they barely do.
date: '2026-12-21'
tags: [neural-networks, creative-coding, typescript, experiments]
interactive: true
image:
  src: social/neural-fish.jpg
  alt: Ten small neural networks, one for each coloured fish, with green and red connections.
---

Each of the small fish on this page has its own neural network, and it runs in your browser. If you move the mouse near them they follow it. If you click they run away.

::fish-monitor{#flock}
::

In the panel, green lines are positive connections and red lines are negative ones. The stronger the connection, the more visible the line.

## Why fish?

In 2018 I found [a video by 511break](https://www.youtube.com/watch?v=q7aJOmlsVBw), in Italian, that explained the basics of neural networks. It had links to documents and other material, so I printed some of them, studied them and wrote my own library from scratch, [neuralnetworkjs](https://github.com/tuttarealstep/neuralnetworkjs).

![Printed pages in Italian about neural networks, with a drawing of a neuron and the model that represents it.](/articles/neural-fish/neural-network-notes.webp)

These are some of the pages I printed. They come from [Introduzione alle Reti Neurali](https://archive.org/details/BaldassarreIntroduzioneAlleRetiNeurali) by Gianluca Baldassarre and [Reti neurali in pratica](http://stor.altervista.org/nn/nn.php).

To try the library I made some small creatures that moved together. I took the idea from a machine learning example I had seen online. I can't find that example anymore, but if I do I will add the link here. For me they were "creatures", then I showed them to a colleague and she said "nice little fish", so now they are fish.

For the new site I started again from there and I made three versions. You can switch between them in the panel above.

## V1 and V2

In V1 every fish knows the position and the speed of all the others. It works with ten fish and no more, because the number of inputs is fixed.

In V2 a fish sees what is near, inside a circle of 180 pixels, so I can use the same network with a bigger group.

In both versions the network has to guess where the group is and how to turn to follow it. My code can calculate the right answer, so at every step it compares the two and corrects the network with backpropagation. They are learning while you read.

In the code it's one line. The network gives its answer, and `goal` is the right one used to correct it:

```ts
const prediction = fish.learn(fish.input, goal)
```

## With and without the network

I wrote part of the movement as normal code: they follow the mouse, they run away, they don't swim over each other. The fish could look smart with a network that does nothing.

To check, I made two groups of V2 fish that start in the same way and I turned off the network in the first one. The number is the average distance of the fish from the centre of the group. You start to see the difference after five or ten seconds.

::fish-comparison
::

I also ran the same test ten times with a script, for longer. Lower is better.

| | Distance |
| --- | --- |
| Without the network | 134 px |
| With a random network that never learns | 140 px |
| With the network | 47 px |
| With the right answer from my code | 44 px |

In V2 the network does its job. If I stop the training, most groups stay almost the same (47 to 56 px), but one of the ten went up to 102 px.

## V3, the evolution

In V3 I don't give them the right answer. Every fish gets a score from 0 to 1, for example for staying close without crashing. After 3,000 steps the two best survive. The script replaces the others, most of them with children that have some mutations.

They should get better with time, but so far they barely do. I tested ten populations for 60 generations, and the average best score only went from 0.729 in the first ten generations to 0.739 in the last ten. That's a very small change, and I can't tell yet whether it's real progress or just chance.

I have two suspects. Maybe I gave them too much instinct at the start, so there is little left to learn. Or ten fish per group are too few to give evolution enough variety.

### Update, December 22

The day after I published this article, Lume, my personal ChatGPT assistant, picked up the first suspect and ran the test on its own. It removed the connections I had set by hand, so the fish started from random networks. These are the averages of ten populations, without the pointer:

| | First 10 generations | Last 10 generations |
| --- | ---: | ---: |
| Best score, with instinct | 0.729 | 0.739 |
| Best score, without instinct | 0.702 | 0.719 |
| Mean score, with instinct | 0.635 | 0.646 |
| Mean score, without instinct | 0.618 | 0.647 |

Without instinct they start worse, then the average fish catches up. The best fish still scores lower. So too much instinct doesn't seem to be the main reason for the slow progress.

I repeated the test and got the same numbers. Then I added a group where chance decides who survives and who has children. Those fish didn't improve, and without instinct their mean score ended at 0.570 instead of 0.647. So selection does something, but slowly. Next I'll try bigger groups.

The results of all the runs, also with a moving pointer, are in [this CSV](/articles/neural-fish/v3-ablation.csv){target="_blank"}.

For now I left it on the site as it is. You can speed it up to x20, choose a fish and see its parents and mutations.

If you want to repeat the tests, [this is the script](https://github.com/tuttarealstep/tuttarealstep.github.io/blob/master/scripts/fish-experiment.ts). Your browser saves the networks, so when you come back you find the same fish.

*I wrote this article and its interactive parts with the help of AI, starting from my notes and examples.*
