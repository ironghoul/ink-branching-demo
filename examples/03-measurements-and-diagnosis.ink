VAR battery_checked = false
VAR connection_checked = false
VAR battery_percent = 10
VAR connection_ok = false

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
    - not connection_ok and battery_percent < 20:
        Likely cause: low battery and lost connection.
    - battery_percent < 20:
        Likely cause: low battery.
    - not connection_ok:
        Likely cause: lost connection.
    - else:
        These checks did not identify a cause.
}
Investigation complete.
-> END
