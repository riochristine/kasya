---
lasdk_sdlc: v1
org: personal
team: solo

repos:
  kasya:
    host: local
    url: /home/riochristine/kasya
    kind: new
    default_branch: main
    branching: trunk
    push: none

tracker:
  type: local

knowledge_bases:
  repo-docs:
    type: local
    path: docs/
    default: true

process:
  workflow: code-ticket
  wbs:
    - analyze
    - implement
    - self-review
    - document
    - qa-handoff
  review:
    approvers: 1
    provider_diverse: false

actions:
  comment:
    enabled: true
    instruction: ""
  link:
    enabled: false
    instruction: ""
  document:
    enabled: true
    target: repo-docs
    instruction: ""
  qa:
    generate_test_cases: false
    capture_evidence: true
    evidence_target: repo-docs
    artifact_prompt: true
    instruction: ""

dod:
  tests_required: true
  coverage_min: 0
  acceptance_format: given-when-then

conventions:
  commit_format: conventional
  code_style: ""
---

# Kasya SDLC Notes

- Personal solo development workflow for Kasya.
- Documentation and verification evidence reside directly within the local docs/ directory.
