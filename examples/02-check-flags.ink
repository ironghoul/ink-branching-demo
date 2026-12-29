VAR battery_checked = false
VAR connection_checked = false

-> checks

=== checks ===
Which check should we try next?

* {not battery_checked} [Check the battery]
    ~ battery_checked = true
    Simulated reading: battery 10%.
    -> checks

* {not connection_checked} [Check the connection]
    ~ connection_checked = true
    Simulated reading: connection active.
    -> checks

* {battery_checked and connection_checked} [Show summary]
    Both checks are complete: battery 10%, connection active.
    -> END
