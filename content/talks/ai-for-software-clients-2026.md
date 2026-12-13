---
title: AI makes code faster. Your project needs more than that.
description: Notes from a talk on how AI changes software development for the clients who commission and buy it, from acceptance criteria and AI sprints to fixed-price contracts.
date: 2026-12-12
---
# AI makes code faster. Your project needs more than that.

In late November 2026 I gave a talk at an offsite of the innovation team of a large Czech energy group. My colleague Tomáš Vokatý introduced Etnetera, and then I had about forty minutes for one question: how does AI change software development for the people who commission and buy it?

The talk changed a lot on the way. Our first brief was AI in products from other industries, and we couldn't find examples strong enough. So we switched to how software gets built with AI today. When the hosts saw our outline, they asked for one more change: talk less about what we do differently as a supplier and more about what they should do differently as a client. That made the talk better.

## Code is only one part of a project

On our projects, agents now write most of the code. Developers direct them and check the result. Development is roughly 20 to 30 % faster than before. Many people expect more, because they have built something with AI themselves and seen how quickly it appears. But a project is more than code. People still have to agree on what to build, test it and get it released.

I compared it to switching to a Formula 1 car. If you need to drive through Prague at 8 in the morning, the fast car won't help much. The traffic around it has to move too.

In our experience, user interfaces get built about twice as fast. Integrations with other systems speed up by about a quarter. The work before development speeds up the least: writing the brief, checking the idea and making decisions. And after development there is testing and release. On one project, once we sped up writing code, testing and deployment started holding us back.

## What the client does differently

- Have the acceptance criteria ready before building starts. The agent writes tests from them first.
- Keep someone from your side with the team for the whole project, not just at the start and the end.
- Decide fast. A small team with agents works close to its limit, so a delay can't be made up later. When an answer takes a week, it shows in the deadline.
- Look at the result in a running app instead of reading documents.
- Once you agree on the spec, keep changes to a minimum. Every change means another round of work.

## Check the idea first

At Etnetera we call it an AI sprint. For one week, our developer and analyst work with your expert. From the first day you can click through a working app, on data that looks like yours. At the end you get the prototype, an analysis and a catalogue of features with a fixed price, and you decide whether to continue.

Someone in the room pointed out that a prototype is quick, and then months go into integration with core systems, data access and security. I agree. The sprint should answer the main questions about the product, so the big project can focus on exactly those problems. And if a whole week with your expert isn't possible, two hours on three days in a row still works better than chasing each other for four months.

For a project worth around a million crowns, I like splitting it in two. First a short discovery for at most about 100,000 crowns, then a priced offer where you can ask the supplier for stronger guarantees.

## Buying software changes too

For years, clients mostly rented a team and paid for hours worked. That fit agile development well. Now the link between hours and delivered software is breaking. An hour of a developer working with agents costs more, because of subscriptions and tokens. And while an agent works on one task, the developer works on another, so hours are harder to report honestly.

If I were on the client's side, I would push suppliers back to fixed prices for finished features, and let them manage their own mix of people and agents. Fixed prices need a good brief up front, which brings us back to the start of the talk.

The most common question was about savings. Someone expected software to become dramatically cheaper. My honest answer: so far we see it more in time than in money. On small projects the difference is big, and something that used to cost 2 million crowns can now cost a few hundred thousand. On large projects, where development isn't the biggest part, the saving is smaller. When we replace people with machine time at full API prices, the money saved is much smaller than the people saved.

## What we haven't solved yet

- Agents without people don't work for us yet. We still need senior developers to direct them.
- The bigger the project, the smaller the speedup. The AI needs more context and makes more mistakes.
- Tight deadlines lead to compromises, and with fast development they cost even more later.
- Without good data and cooperation on the client's side, nothing gets faster.

That's why I recommend starting with a smaller pilot and measuring from day one.

Thanks to the hosts for the invitation and for the feedback that reshaped the talk, and to Tomáš for opening it.
