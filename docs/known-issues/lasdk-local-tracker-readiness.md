# LASDK Local Tracker Readiness Observation

## Status

Open observation in LASDK 4.11.0-beta.2.

This note records the behavior observed during the Kasya workspace setup. It does not identify a confirmed root cause.

## Environment

- LASDK version: 4.11.0-beta.2
- Operating environment: WSL2, Linux x86_64
- Project: Kasya
- Repository: `/home/riochristine/kasya`
- Tracker choice: Local
- Delivery provider: OpenCode
- OpenCode governed preflight: Passed

## Expected Behavior

Kasya is configured to use LASDK's local tracker:

The expectation is that LASDK readiness recognizes the local tracker as the project's tracker profile.

## Observed Behavior

The following commands succeed:

```text
lasdk onboard
→ WORKSPACE_ONBOARD_PASS
→ 11 of 11 checks passed

lasdk sdlc validate
→ valid

lasdk sdlc show
→ tracker: local

lasdk sdlc set-tracker local
→ tracker set to local
```

However:

```text
lasdk readiness --json
```

continues to report:

```json
{
  "tracker": null,
  "missing": ["tracker_profile"],
  "can_update_tracker": false,
  "can_mark_done": false
}
```

The reported safe next action remains:

```text
lasdk onboard
```

even though onboarding already passes all checks.

## Impact

The repository, Git history, GitHub remote, documentation, OpenCode provider, security configuration, and SDLC configuration are operational.

The discrepancy appears limited to LASDK's readiness recognition of the local tracker. Formal tracker updates and LASDK's recorded completion state may remain unavailable until this behavior is clarified or corrected.

## Actions Already Attempted

The following were completed successfully and should not be repeated unless the LASDK version changes:

- Created the project-specific LASDK workspace configuration.
- Passed lasdk security-doctor.
- Passed lasdk onboard with 11 of 11 checks.
- Created and validated .lasdk/sdlc.md.
- Configured tracker.type as local.
- Ran lasdk sdlc set-tracker local.
- Confirmed the tracker through lasdk sdlc show.
- Re-ran LASDK readiness checks.

No LASDK product files were manually patched.

## Follow-Up Question

Does LASDK 4.11.0-beta.2 require a separate tracker profile for the local tracker, or should the valid tracker.type: local entry in .lasdk/sdlc.md satisfy readiness?

## Temporary Decision

Keep the tracker configured as local.

Do not repeatedly rerun onboarding, setup wizard, or tracker setup while using the same LASDK version. Continue product planning and development while treating formal tracker updates and LASDK-completion recording as potentially unavailable.
