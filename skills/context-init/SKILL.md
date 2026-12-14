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
| Request for a proposal or limited inventory only | Give a read-only design and gaps. Stop before staging |
| Ready, legacy, invalid or active run | Follow the Skill's state rules. Never overwrite an existing tree |
| Incomplete evidence or conflicting ownership | Identify the missing facts and stop. Do not publish a partial Init |
| Adequate repository coverage | Apply the Writing guide and shared Transaction procedure |

## Procedure

1. Inventory the implementation, tests, type and lint constraints and delivery inputs. Give Investigators
   complementary questions about boundaries, data flow, integration and cross-cutting contracts.
2. Resolve gaps. Begin init in deep mode with repository scope. Give one Recorder a bootstrap Brief limited
   to the complete returned candidate. Include task routes, useful exceptions, real sources and negative tests.
3. Validate, obtain Investigator review of the complete candidate and repository-wide coverage, and follow
   the shared approval and commit rules. Let Runtime create the convergence baseline.

## Output

Report created Domains and Documents, a representative task route, checked evidence and outstanding assumptions.

## Completion criteria

Verify ready inspection, valid graph, confirmations and usable routes after commit. Mark insufficient coverage
incomplete. A plan or dry run cannot establish initialization.
