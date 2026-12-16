// SAMPLE content for testing the page and for seeing the format. Invented prompts, not a real person.
// The real school is written by the skill into <out>/site/content.js. Format: references/content-format.md
window.SCHOOL = {
  updated: "1 Jan 2027",
  stats: { prompts: 412, sessions: 58, median: 64, short: 97, lateShare: "9%" },
  ui: {
    headline: "Sample school: fewer redo rounds",
    startHint: "Sample data. Start with Prompting.",
    note: { title: "What the AI already does for you", text: "Sample note: rules you set once, in your tool's rules file, apply to every session." }
  },
  modules: [
    { id: "prompting", icon: "prompting", t: "Prompting", blurb: "Ask so the first try lands.", lessons: [
      { id: "p1", kind: "rewrite", t: "Define done", min: 5, short: "Two or three checks end the guessing.",
        principle: "“Make it better” has no finish line, so the AI guesses one. Name two or three things you could check and it aims at those.",
        quotes: [["make the landing page better", "3 Jan · Codex (sample)"], ["still not right, try again", "3 Jan · Codex (sample)"]],
        cost: "Four rounds on the same page because nobody said what better meant.",
        better: "The landing page loses visitors. Done means: the headline says what we sell in under 10 words; the sign-up button is visible without scrolling on a phone. Don't touch: the pricing section.",
        win: "Write “Done means:” and two checks before you send.",
        task: "fix the settings screen, it's confusing" },
      { id: "p2", t: "Show it", min: 4, short: "One screenshot replaces three rounds of describing.",
        idea: "Words like “cluttered” mean something different to every reader.\n\nAttach a screenshot and circle the part. Add one reference you like.\n\n- Screenshot of the problem\n- One example you like\n- **Two things** to copy from it",
        ex: { q: "the header looks off", w: "5 Jan · Codex (sample)", note: "Three replies went to guessing which part looked off." },
        do: { text: "Next time something looks wrong, send a screenshot with one sentence.", prompt: "[screenshot attached] The header wraps to two lines on my phone. Done means: one line at 375px wide." },
        check: [{ q: "What fixes “it looks off” fastest?", o: ["Say it again louder", "A screenshot with the part named", "Ask for five versions"], a: 1, why: "The picture shows exactly which part you mean." }] }
    ] },
    { id: "verify", icon: "verify", t: "Checking AI work", blurb: "Know it works without reading every line.", lessons: [
      { id: "v1", t: "Ask for evidence", min: 4, short: "A claim of “done” is not proof.",
        idea: "Ask what the AI ran and what it saw. A test result or a screenshot is evidence; “it should work now” is not.",
        do: { text: "End your next request with this line.", prompt: "When done, show me the command you ran and its output." },
        check: [{ q: "Which is evidence?", o: ["“Should work now”", "The test output", "“I fixed it”"], a: 1, why: "Only output shows what actually happened." }] }
    ] }
  ],
  quiz: [{ a: "make it better", b: "Make the button visible without scrolling on a phone. Done means: it shows at 375px.", good: "b", why: "B says what done looks like.", l: "p1" }],
  tools: [{ n: "/plan", used: "0", when: "Before a big change.", how: "Type <code>/plan</code> and describe the change.", tr: "Plan the next feature before any code." }],
  templates: [["A big request", "<what and why>\nDone means: <2–3 checks>\nDon't touch: <what must keep working>\nShow me: <screenshot / summary>"]],
  weeks: [["Week 1", "Define done", ["Add “Done means” to 3 prompts", "Notice one redo you avoided"]]],
  nums: [["Prompts with a “done means”", 3, "y"], ["Prompts with a vague word", 41, ""]],
  strengths: [["You give context", "Most prompts say which file or screen."]],
  glossary: [["Context window", "Everything the AI can see at once in one session."]],
  updates: [{ date: "1 Jan 2027", title: "Sample school", items: ["Two sample modules to test the page."] }]
};
