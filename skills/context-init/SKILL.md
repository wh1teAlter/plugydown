---
description: Initialize Plugydown Context from verified repository evidence in an absent repository.
disable-model-invocation: true
name: context-init
---
# Initialize Plugydown Context

## Goal

Build the smallest complete set of Domains and Documents that answers real repository questions.

## Preconditions

Load the Context Operating Skill and follow its **Init** route. Require repository-wide Init authorization,
absent Context and Deep review. Treat user-selected Markdown as input and preserve host rules in place.

## Decision Table

| Finding | Action |
|---|---|
| Request for a proposal or limited inventory only | Give a read-only design and gaps. Stop before staging or Git evidence collection |
| Ready, legacy, invalid or active run | Follow the Skill's state rules. Never overwrite an existing tree |
| Incomplete evidence or conflicting ownership | Identify the missing facts and stop. Do not publish a partial Init |
| Adequate repository coverage | Apply the Writing guide and shared Transaction procedure |

## Procedure

1. Negotiate via Runtime even on absent Context. Have Investigator cover the nine Planning questions, grouping related answers.
2. Main builds the inline plan before staging. Name the single repository guide, owners and actual acceptance tasks.
3. Only for evidenced incidents or reusable successful patterns, ask Reflector for read-only analysis under Extraction and amend the plan. Stop on critical unknowns.
4. Freeze the resolved evidence. Begin repository Deep Init with `authoring: {policy: init}`. Assign
   one bootstrap Recorder the Writing guide. Write only approved Markdown inside the returned candidate.
5. Run the candidate check and validate using Quality and Transaction. Return structural blockers to Recorder.
6. Have Investigator independently review complete inputs and candidate. Require truthful scope and exceptions.
7. Main replays planned questions from domain.md to answers, exceptions and checks. Follow Transaction for
   fresh approval, commit and verification. A dry run ends at validation. Let Runtime create the baseline.

## Output

Report created Domains and Documents, a representative task route, checked evidence and outstanding assumptions.

## Completion criteria

Verify ready inspection, valid graph, confirmations and usable routes after commit. Mark insufficient coverage
incomplete. A plan or dry run cannot establish initialization.
