"""Petty Court episode specs (same 9-beat template every episode)."""
import sprites as SP
import sprites2 as SP2
import sprites3 as SP3

EPISODES = {
    3: dict(
        case="CASE #003  ·  THE WI-FI ROUTER",
        hook="DISCONNECTED AT 1 HP",
        defendant=lambda m: SP3.router(m), def_voice=("am_fenrir", 1.0, 0.92),
        witness=SP3.microwave, wit_voice=("af_nicole", 1.1, 1.08), wit_tag="THE WITNESS",
        exhibit=SP3.screen_lost, def_word="A BREAK?!", wit_word="DRAMA QUEEN",
        custody=lambda: SP.sock("nervous"), custody_text="THE SOCK GOT A LAWYER",
        lines=[
            ("clip", "One kill from winning. Then this router cut him off."),
            ("judge", "Mid-match? Even toast has limits."),
            ("clip", "Exhibit A. Connection lost. Final round."),
            ("def", "I needed a break."),
            ("crowd", None),
            ("wit", "I turn on, he panics. Drama queen."),
            ("judge", "Abandoning a gamer. Disgusting."),
            ("judge", "Guilty or not? Comments decide. Court is adjourned."),
        ],
        keys={"WINNING.", "CUT", "OFF.", "LIMITS.", "LOST.", "ROUND.", "BREAK.", "PANICS.", "DRAMA",
              "QUEEN.", "DISGUSTING.", "LAWYER."},
    ),
    4: dict(
        case="CASE #004  ·  THE ALARM CLOCK",
        hook="ASSAULT AT 6:30 AM",
        defendant=lambda m: SP3.alarm(m), def_voice=("am_adam", 1.05, 1.0),
        witness=SP3.snooze, wit_voice=("am_liam", 0.95, 1.2), wit_tag="THE WITNESS",
        exhibit=SP3.alarm_list, def_word="YOU SET ME!", wit_word="PRESSED 9 TIMES",
        custody=lambda: SP2.charger("smug"), custody_text="CHARGER: OUT ON BAIL",
        lines=[
            ("clip", "Six thirty A M. This alarm screamed into my client's ear."),
            ("judge", "On a school day? Barbaric."),
            ("clip", "Exhibit A. Five alarms. This was planned."),
            ("def", "You set me!"),
            ("crowd", None),
            ("wit", "Pressed nine times. Nobody asks how I'm doing."),
            ("judge", "Waking a teenager? The worst crime."),
            ("judge", "Guilty or not? Comments decide. Court is adjourned."),
        ],
        keys={"SCREAMED", "EAR.", "BARBARIC.", "PLANNED.", "ME!", "NINE", "TEENAGER.", "WORST", "BAIL."},
    ),
    5: dict(
        case="CASE #005  ·  THE FRIDGE",
        hook="THE LAST SLICE IS GONE",
        defendant=lambda m: SP3.fridge(m), def_voice=("bm_lewis", 0.95, 0.9),
        witness=SP3.broccoli, wit_voice=("af_sky", 1.05, 1.15), wit_tag="THE WITNESS",
        exhibit=SP3.pizza_box, def_word="NO QUESTIONS", wit_word="SUSPICIOUS...",
        custody=lambda: SP.sock("panic", cuffs=False), custody_text="THE SOCK HAS ESCAPED",
        lines=[
            ("clip", "One slice of pizza. Last night. This morning? Gone."),
            ("judge", "My crumbs are shaking."),
            ("clip", "Exhibit A. Empty box. One sad crust."),
            ("def", "I don't ask questions."),
            ("crowd", None),
            ("wit", "Nobody takes me. But the pizza? Suspicious."),
            ("judge", "Someone's lying. Probably your sibling."),
            ("judge", "Guilty or not? Comments decide. Court is adjourned."),
        ],
        keys={"PIZZA.", "GONE.", "SHAKING.", "EMPTY", "CRUST.", "COLD.", "QUESTIONS.", "SUSPICIOUS.", "LYING.",
              "SIBLING.", "ESCAPED."},
    ),
}
