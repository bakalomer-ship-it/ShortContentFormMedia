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
            ("clip", "Your honor, my client was one kill away from winning. Then this router disconnected him."),
            ("judge", "One kill away? That's tragic. Even for toast."),
            ("clip", "Exhibit A. Connection lost. In the final round. Again."),
            ("def", "I needed a break. Everyone needs a break."),
            ("crowd", None),
            ("wit", "Every time I turn on, he panics. Total drama queen."),
            ("judge", "Abandoning a gamer mid-match. Disgusting."),
            ("judge", "Guilty, or not guilty? Comments decide. Also, the sock got a lawyer. Court is"),
        ],
        keys={"WINNING.", "DISCONNECTED", "HIM.", "TRAGIC.", "TOAST.", "LOST.", "AGAIN.", "BREAK.", "PANICS.", "DRAMA",
              "QUEEN.", "DISGUSTING.", "LAWYER."},
    ),
    4: dict(
        case="CASE #004  ·  THE ALARM CLOCK",
        hook="ASSAULT AT 6:30 AM",
        defendant=lambda m: SP3.alarm(m), def_voice=("am_adam", 1.05, 1.0),
        witness=SP3.snooze, wit_voice=("am_liam", 0.95, 1.2), wit_tag="THE WITNESS",
        exhibit=SP3.alarm_list, def_word="JUST DOING MY JOB", wit_word="PRESSED 9 TIMES",
        custody=lambda: SP2.charger("smug"), custody_text="CHARGER: OUT ON BAIL",
        lines=[
            ("clip", "Your honor, at six thirty this morning, this alarm clock screamed directly into my client's ear."),
            ("judge", "Six thirty? On a school day? Barbaric."),
            ("clip", "Exhibit A. Five alarms. Five minutes apart. This was planned."),
            ("def", "I was only doing what you asked me to do."),
            ("crowd", None),
            ("wit", "I got pressed nine times. Nine! Nobody ever asks how I'm doing."),
            ("judge", "Waking a teenager. The worst crime there is."),
            ("judge", "Guilty, or not guilty? Comments decide. And the charger is out on bail. Court is"),
        ],
        keys={"SCREAMED", "EAR.", "BARBARIC.", "PLANNED.", "ASKED", "NINE", "NINE!", "TEENAGER.", "WORST", "BAIL."},
    ),
    5: dict(
        case="CASE #005  ·  THE FRIDGE",
        hook="THE LAST SLICE IS GONE",
        defendant=lambda m: SP3.fridge(m), def_voice=("bm_lewis", 0.95, 0.9),
        witness=SP3.broccoli, wit_voice=("af_sky", 1.05, 1.15), wit_tag="THE WITNESS",
        exhibit=SP3.pizza_box, def_word="NO QUESTIONS", wit_word="SUSPICIOUS...",
        custody=lambda: SP.sock("panic", cuffs=False), custody_text="THE SOCK HAS ESCAPED",
        lines=[
            ("clip", "Your honor, last night there was one slice of pizza in this fridge. This morning? Nothing."),
            ("judge", "A missing slice. My crumbs are shaking."),
            ("clip", "Exhibit A. The box. Empty. Except for one sad crust."),
            ("def", "I just keep things cold. I don't ask questions."),
            ("crowd", None),
            ("wit", "Nobody ever takes me. But the pizza? Gone in one night. Suspicious."),
            ("judge", "Someone in this house is lying. And it might be your sibling."),
            ("judge", "Guilty, or not guilty? Comments decide. And, uh, the sock has escaped. Court is"),
        ],
        keys={"PIZZA", "NOTHING.", "SHAKING.", "EMPTY.", "CRUST.", "COLD.", "QUESTIONS.", "GONE", "SUSPICIOUS.", "LYING.",
              "SIBLING.", "ESCAPED."},
    ),
}
