# Branching Logic with ink

Sample project for my POS starter guide.

A small robot troubleshooting guide with simulated checks and no real hardware. The inkjs browser version will follow.

Open an `.ink` file in [Inky](https://www.inklestudios.com/ink/) and use the preview on the right. Restart the preview to try another path.

The learning checkpoints in `examples/` are:

- `02-check-flags.ink`: variables, conditional choices and a shared menu.
- `03-measurements-and-diagnosis.ink`: simulated inputs and three possible results.
- `04-stored-outcome.ink`: stored result identifiers, combined-fault detection, a constant threshold and a shared summary.

Compiler/play checks used Inky 0.15.2 on Windows ARM64; the browser version is not implemented yet. For examples 03 and 04, change `battery_percent` and `connection_ok` at the top, then restart. Try `10`/`true`, `80`/`false` and `80`/`true`. These cover low battery, lost connection and an unidentified cause. Example 04 also handles `10`/`false` as both faults; its combined condition comes before the individual conditions. Example 03 remains the earlier three-case exercise. The fictional low-battery rule is below 20%.
