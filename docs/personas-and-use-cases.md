# Personas & Use Cases — ANCHOR

## 1. Primary Personas

### Persona A: Aarav — Final-Year CS Student & Job Seeker (Primary Archetype)
- **Context:** Balancing college coursework, capstone project, internship/placement applications, coding interview prep, personal errands, and family commitments.
- **Pain Points:** Keeps tasks in WhatsApp messages to himself, loses track of which applications need follow-ups, procrastinates on large ambiguous tasks ("work on portfolio"), and feels overwhelmed before deadlines.
- **How ANCHOR Helps:**
  - Unloads a messy evening brain dump in 20 seconds; reviews extracted assignment deadline, friend call, internship application, and portfolio session.
  - Uses **First Move** + 10-minute starter to open his portfolio repo and resume from his **Future Me checkpoint**.
  - Tracks internship applications in **Opportunities** and pending recruiter replies in **Open Loops**.
  - Receives reliable WhatsApp/Email reminders (in Phase 4) when deadlines approach, even if he hasn't opened the app.

### Persona B: Meera — Early-Career Product Engineer / Freelancer
- **Context:** Manages deep engineering sprints alongside client communications, recurring bills/renewals, reading lists, and side projects.
- **Pain Points:** Calendar gets packed without buffers; forgets promises made in meetings; switches between 5 apps and spends Sunday evenings just re-organizing tasks.
- **How ANCHOR Helps:**
  - Uses **Time Intelligence** to separate hard client deadlines from planned work sessions and protect lunch/commute buffers.
  - Logs decisions in **Memory Vault** ("Chose Postgres over Mongo for project X because...") so she never re-litigates past choices.
  - Triggers **Low-Energy** or **Recovery** mode after an exhausting sprint day without losing momentum or facing red overdue badges.

### Persona C: Rohan — Multi-Track Builder Preparing for Relocation / Exams
- **Context:** Juggling document renewals, travel prep, study milestones, appointments, and social commitments.
- **Pain Points:** High-consequence administrative deadlines (passport renewal, exam registration, rent payment) slip through cracks in standard to-do apps.
- **How ANCHOR Helps:**
  - Uses **Life Admin** for document expiries and recurring bills (without storing sensitive IDs or bank credentials).
  - Relies on **Personal Rules** (e.g., "Notify me 14 days, 3 days, and 1 day before hard administrative deadlines") and **Weekly Reset** to catch stalled items early.

---

## 2. Key Use Cases

1. **UC-01: Brain Dump to Structured Plan:** User types *"Submit DBMS assignment by Wednesday 5pm, call Priya tomorrow evening, apply to Stripe SWE intern role before Friday, and refactor auth middleware this weekend"* → System saves raw text → Mock/AI proposes 4 distinct items (deadline task, follow-up/open loop, opportunity, project task) with editable fields and explicit confidence/origin tags.
2. **UC-02: Overcoming Task Paralysis (First Move):** User sees *"Prepare portfolio case study (2h)"* and keeps postponing it → System detects 2 postponements via Personal Rule → Offers 5-minute starter ("Open draft doc and write 3 bullet headers") and saves a Future Me checkpoint when finished.
3. **UC-03: Disrupted Day Recovery:** User missed 3 planned sessions due to an unexpected family errand → Switches to **Recovery Mode** → Selects *"Something more important came up"* → System builds a 2-item **Minimum Viable Day** and proposes moving non-urgent items without altering hard deadlines.
4. **UC-04: Reliable External Reminder (Design Target):** User sets a hard deadline on a scholarship application with `Email + WhatsApp` reminders at `-3d` and `-4h` → Durable workflow engine schedules timezone-aware jobs, re-checks completion & quiet hours before sending, and logs delivery state.
5. **UC-05: Context Recall ("Where did I stop?"):** User returns to a stalled project after 10 days → Opens Project Command Center → Immediately reads the **Future Me Checkpoint** (*"Done: API schema. Stopped at: auth middleware error handling. Next step: write unit test for token expiry"*).
