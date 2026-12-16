---
title: "Techrekpodden #331: When writing code is no longer enough"
description: Notes from my episode on Techrekpodden with Carl-Johan Hamilton, on broader engineers, smaller teams, AI-first project managers, pricing and safe AI agents.
date: 2026-12-16
---
# Techrekpodden #331: When writing code is no longer enough

In November 2026 I sat down in Stockholm with Carl-Johan "CJ" Hamilton from [Ants Tech Recruiters](https://ants.se/) to record episode 331 of [Techrekpodden](https://techrekpodden.libsyn.com/). It was my first podcast. I'd met CJ in Stockholm at Solver X a year earlier, and when I was back in town we spent about 55 minutes talking about how AI is changing software teams, consulting and hiring. The conversation is in English, with a short Swedish intro and outro.

You can listen on [Spotify](https://open.spotify.com/episode/2Pr6AiCL7pqp5y6bNZF1Q0) or [Libsyn](https://techrekpodden.libsyn.com/331-when-writing-code-is-no-longer-enough), and read the episode page on the [Ants website](https://ants.se/kunskapsbanken/nar-det-inte-langre-racker-att-skriva-kod/) (in Swedish).

## One year changed the mood

About 60% of the people at [Etnetera](https://www.etnetera.cz/) are developers and engineers. A year before this recording, plenty of them didn't believe AI would change how we build production software. By November 2026, only a few percent of our developers still thought software would be built the same way it was over the previous ten years.

The pattern we see now is different: agents do much of the coding, while engineers build the environment for them and handle what agents can't.

As a developer, sitting quietly at your computer and only writing code is getting harder to justify. Deep engineering still matters: architecture, maintainability and knowing what good software looks like. But engineers also spend more time talking with customers and understanding their business, instead of waiting for a project manager to hand them a task.

## Smaller teams and the cost of easy code

Specialist roles like backend, frontend, DevOps, iOS and Android are converging into a broader engineering role that carries a product from architecture to production and maintenance.

On one web platform we build for investment brokers, a team that used to take 8 to 10 people now runs with 4. Four people can't each be a narrow specialist, and spreading one pure specialist across four or five clients breaks down once every project needs deep context. Specialists like security or DevOps still join when needed, just for limited stints across projects. I wrote more about this shift in [Project teams are getting smaller and wider](/ideas/smaller-wider-teams/).

CJ asked whether we'll need fewer engineers. I think we probably will. With tools like Claude Code and Codex, almost anyone can build working software, so writing code is becoming the easy part of a project. The harder job for a consultancy is guiding clients on what not to build. Users don't want endless new features, and cheap software has a hidden cost: someone still has to own it, maintain it and deal with it after its author leaves.

## Pricing when hours stop matching output

My rough estimate is that people ship maybe 20 to 30% more software in the same time, though we're still trying to measure it properly. Individual features get cheaper, while a full-time developer costs more than two years ago because you pay for both the person and the AI tools.

My first reaction in the conversation was that billing by human hours won't survive once agents do part of the work. In practice we're in a transition. Hourly billing still works for now, we're introducing AI fees, and the hard part is proving the extra value when customers expect AI to lower their bill. That leads to uncomfortable conversations: could a team of six become three people at a higher rate for a lower total? I covered how contracts are changing in [Hourly billing won't survive AI agents](/ideas/end-of-hourly-billing/).

## What changes for project managers

Faster projects and clients asking for fixed price again still need someone to guard scope, keep expectations clear and act as a single point of contact.

When we hire project managers at Etnetera, we look at their personal GitHub and what they've built over the past few months. They still have to be project managers first, with the soft skills to lead client conversations. On top of that, I want people who can challenge requirements, build a quick prototype and pull all project information into one place.

We treat the project repository as the single source of truth: code, specifications and meeting transcripts sit together so people and agents share the same context. In interviews I like to ask candidates: you have this repository, what do you build first, and why? Then I ask whether it's a gimmick that looks cool or something that wasn't possible before. One strong answer from a candidate was an agent that compares the original specification with what the team built, to catch scope creep early. More on what we look for in [What we look for in an AI-first project manager](/ideas/ai-first-project-manager/).

## Permissions, data and token costs

The companies doing well with AI give people tools to experiment, while keeping context and access under control.

That's why we built [Etnetera Agentic](https://www.etnetera.cz/en/etnetera-agentic), first for ourselves and then for clients. At its core it's an LLM gateway that works like a VPN for prompts. It masks sensitive data like IBANs, card numbers or IDs before a prompt reaches the model, unmasks the reply on the way back, and controls which MCP tools each agent can use. If a salesperson connects Claude to HubSpot and types "start over", you don't want the agent wiping the customer log. I suggest setting permissions for agents like you would for new employees: give them access to what their job needs, and nothing more. There's more on permissions and budgets in [Give AI agents the permissions of a new employee](/ideas/agent-permissions/).

Near the end of the episode we talked about Europe versus the US and the cost of running AI at scale. European companies I meet care more about sustainable adoption than chasing AGI, and more of them want an exit option from US providers. That's another reason Agentic is model-agnostic: if a provider raises token prices tenfold, you can switch. Subscriptions hide what tokens cost today, but large companies paying API prices have to decide who gets AI, set budgets per task and per sub-agent, and pick the right model for each step.

## Links

- [Episode 331 on Spotify](https://open.spotify.com/episode/2Pr6AiCL7pqp5y6bNZF1Q0)
- [Episode 331 on Libsyn](https://techrekpodden.libsyn.com/331-when-writing-code-is-no-longer-enough)
- [Episode page on Ants](https://ants.se/kunskapsbanken/nar-det-inte-langre-racker-att-skriva-kod/) (Swedish)
- [Techrekpodden](https://techrekpodden.libsyn.com/) and [Ants Tech Recruiters](https://ants.se/)

Thanks to Carl-Johan Hamilton and the team at Ants for inviting me on the show.
