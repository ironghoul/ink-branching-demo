EXTERNAL read_battery()
EXTERNAL read_connection()
EXTERNAL read_motor_log()

// Change these values when previewing in Inky. The browser uses its mock device.
VAR preview_battery_percent = 80
VAR preview_connection_ok = true
VAR preview_motor_log = "MOTOR_BLOCKED"

VAR battery_checked = false
VAR connection_checked = false
VAR motor_checked = false
VAR battery_percent = -1
VAR connection_ok = false
VAR motor_log = ""
VAR outcome = ""
CONST LOW_BATTERY_LIMIT = 20

-> checks

=== checks ===
Which check should we try next?

* {not battery_checked} [Check the battery]
    ~ battery_percent = read_battery()
    ~ battery_checked = true
    Simulated reading: battery {battery_percent}%.
    -> checks

* {not connection_checked} [Check the connection]
    ~ connection_ok = read_connection()
    ~ connection_checked = true
    {
        - connection_ok:
            Simulated reading: connection active.
        - else:
            Simulated reading: connection inactive.
    }
    -> checks

* {basic_checks_complete() and not basic_fault_found() and not motor_checked} [Read motor log]
    ~ motor_log = read_motor_log()
    ~ motor_checked = true
    Simulated motor log: {motor_log}.
    -> checks

* {basic_checks_complete() and (basic_fault_found() or motor_checked)} [Show diagnosis]
    -> diagnosis

=== diagnosis ===
{
    - battery_percent < LOW_BATTERY_LIMIT and not connection_ok:
        ~ outcome = "low_battery_and_lost_connection"
        Likely cause: low battery and lost connection.
    - battery_percent < LOW_BATTERY_LIMIT:
        ~ outcome = "low_battery"
        Likely cause: low battery.
    - not connection_ok:
        ~ outcome = "lost_connection"
        Likely cause: lost connection.
    - motor_log == "MOTOR_BLOCKED":
        ~ outcome = "motor_blocked"
        The motor log indicates an obstruction.
    - motor_log == "MOTOR_DRIVER_ERROR":
        ~ outcome = "motor_driver_error"
        The motor driver reports a fault.
    - else:
        ~ outcome = "not_identified"
        These checks did not identify a cause.
}
-> summary

=== summary ===
Investigation complete.
Battery reading: {battery_percent}%.
{
    - connection_ok:
        Connection: active.
    - else:
        Connection: inactive.
}
{motor_checked:
    Motor log: {motor_log}.
}
-> END

// Pure ink helpers keep the choice conditions readable.
=== function basic_checks_complete() ===
~ return battery_checked and connection_checked

=== function basic_fault_found() ===
~ return battery_percent < LOW_BATTERY_LIMIT or not connection_ok

// Inky preview fallbacks supply readings only, never diagnosis rules.
=== function read_battery() ===
~ return preview_battery_percent

=== function read_connection() ===
~ return preview_connection_ok

=== function read_motor_log() ===
~ return preview_motor_log
