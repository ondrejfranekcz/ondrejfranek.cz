---
title: Give AI agents the permissions of a new employee
description: Agents should get the context they need, but only the access their job requires. How I think about permissions, data and token budgets when companies connect agents to their data.
date: 2026-11-11
---
# Give AI agents the permissions of a new employee

When a company connects AI agents to its data, I suggest treating each agent like a new employee. It gets the context it needs for its job, and only the permissions that job requires. Each step of an automation gets only its own rights.

Data matters more than it used to. A few years ago, having your data in order was nice to have. Today agents can't do anything useful without it. That doesn't mean cleaning up the whole company first. I'd start with one workflow and about five data sources, and improve from there.

Then there's cost. A company of up to about 150 people can get by with the subsidised plans from AI vendors. A bank with thousands of people needs budgets per task and per sub-agent. It also needs a way out if a provider raises prices, say ten times. That's why we built [Etnetera Agentic](https://www.etnetera.cz/en/etnetera-agentic) as a model-agnostic gateway. It masks sensitive data in prompts, limits which tools and actions an agent can use, and sets a budget for each workflow.

The last piece is people. When everyone can build their own automations, my guess is that about 80% of what they build will be great and 20% can do damage. Our AI ambassadors coach people to build things themselves and help them find where the limits are.
