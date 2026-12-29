VAR battery_checked = false
VAR connection_checked = false
VAR battery_percent = 10
VAR connection_ok = true
VAR outcome = ""
CONST LOW_BATTERY_LIMIT = 20

-> checks

=== checks ===
Which check should we try next?

* {not battery_checked} [Check the battery]
    ~ battery_checked = true
    Simulated reading: battery {battery_percent}%.
    -> checks

* {not connection_checked} [Check the connection]
    ~ connection_checked = true
    {
        - connection_ok:
            Simulated reading: connection active.
        - else:
            Simulated reading: connection inactive.
    }
    -> checks

* {battery_checked and connection_checked} [Show diagnosis]
    -> diagnosis

=== diagnosis ===
{
    - battery_percent < LOW_BATTERY_LIMIT && not connection_ok:
        ~ outcome = "low_battery_and_lost_connection"
        Likely cause: low battery and lost connection.
    - battery_percent < LOW_BATTERY_LIMIT:
        ~ outcome = "low_battery"
        Likely cause: low battery.
    - not connection_ok:
        ~ outcome = "lost_connection"
        Likely cause: lost connection.
    - else:
        ~ outcome = "not_identified"
        These checks did not identify a cause.
}
-> summary

=== summary ===
Investigation complete.
Battery reading: {battery_percent}%.
-> END
