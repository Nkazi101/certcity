# CertCity design direction (2026-11-26)

This is the design system and the reasoning behind it. Every rule below names its source. Where a rule is our own inference from several sources, it says so.

It builds on [ai-slop-audit.md](ai-slop-audit.md) (copy and visual tells, 2026-11-24) and [C-visual-direction.md](C-visual-direction.md) (the 3D art brief). It does not replace the product rules already settled in memory: missions first; orient before the task; guidance stays in reach; characters speak human.

---

## 1. Who we design for

**Revised 2026-11-26 after owner feedback.** The first draft described the user as "a working professional with an exam date" and asked for "a serious tool with a world in it, not a toy." That was too narrow. Partner-only exam access is a temporary rule. The audience is **founders, high-school students and working professionals, through one product**. Some are booked for an exam and some just want to learn applied AI. The UI should feel **hybrid**: playful and fresh, a break from boring corporate software, but always directed. Section 1b sets out how.

| Finding | Source | What it means for the UI |
|---|---|---|
| Claude certs are role-based today, and partner firms need certified headcount for their tier, so some learners study because work asks them to. Access will widen beyond partners. | [Anthropic: four role-based certifications](https://claude.com/blog/four-role-based-claude-certifications); [partner FAQ](https://anthropic-partners.skilljar.com/page/faq-certifications) | Professionals with an exam date are one group, not the whole audience. Nothing in the UI should depend on eligibility or seniority. |
| The real exam is scenario judgement between plausible designs. People who passed say building something real was the best preparation. | [Udacity: exam explained by someone who passed](https://www.udacity.com/blog/the-claude-certified-architect-exam-explained-by-someone-who-passed-it/) | Missions *are* exam preparation. Say which exam skill each one trains, in plain words, beside the mission. |
| Candidates are mid-career. AI-cert intent doubled from 2022 to 2024. Time is the main barrier. | [Pearson VUE 2025 candidate report](https://plc.pearson.com/en-GB/news-and-insights/news/pearson-releases-the-2025-value-of-it-certification-candidate-report); [LinkedIn Workplace Learning 2018](https://business.linkedin.com/content/dam/me/learning/en-us/pdfs/linkedin-learning-workplace-learning-report-2018.pdf) | Show the time cost of the next thing. Make every session resumable. |
| The trust question is "is this like the real exam?" Readiness means a score that predicts the real one. | [Tutorials Dojo reviews](https://portal.tutorialsdojo.com/forums/discussion/difficulty-comparing-to-real-exam/); [AWS certification prep](https://aws.amazon.com/certification/certification-prep) | Show readiness per exam domain. Keep coverage and accuracy separate. Show any prediction as a range with its evidence ([Derivita](https://support.derivita.com/understanding-the-readiness-score), [Magoosh](https://magoosh.zendesk.com/hc/en-us/articles/203445619)). |
| AWS Cloud Quest, the closest product to ours, is praised for its NPC conversations and labs. It is criticised for slow, unresponsive controls, and its 2026 relaunch added teleport travel and simpler onboarding. | [dev.to review](https://dev.to/aws-builders/first-impressions-of-the-new-aws-cloud-quest-cloud-practitioner-adventure-4bco); [AWS blog, 2026 relaunch](https://aws.amazon.com/blogs/training-and-certification/introducing-the-new-aws-cloud-quest-ai-powered-practice-hands-on-building-and-a-path-to-official-aws-badges/) | Keep the city as the map and the backdrop. Make getting to the work one click. While the learner is working, the work gets the screen. |
| Games help learning modestly (d ≈ 0.3), but they did not significantly raise motivation. Badges and leaderboards lowered motivation and exam scores in a 16-week course. Interesting but irrelevant detail hurts learning, most of all under time pressure. | [Wouters et al. 2013](https://research-portal.uu.nl/en/publications/a-meta-analysis-of-the-cognitive-and-motivational-effects-of-seri/); [Hanus & Fox 2015](https://dblp.org/rec/journals/ce/HanusF15); [Rey 2012 via PMC](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8442593/) | No XP, leaderboards or streak guilt. Progress is exam coverage. Decoration around the task gets cut. |
| Credibility is judged fast and on small details: professional look, up-to-date content, no errors of any kind. | [Stanford Web Credibility guidelines](https://credibility.stanford.edu/guidelines); [NN/g trustworthy design](https://nngroup.com/articles/trustworthy-design/) | One inconsistent button costs more trust than the 3D city earns. Consistency is a credibility feature. |
| Teens (13–17) are put off by anything babyish: "the word 'kid' is a teen repellent". They dislike heavy animation, garish colour and long text, and prefer clean, polished design and interactivity that lets them *do* something. When a task fails, "they blame you." | [NN/g, websites for teenagers](https://www.nngroup.com/articles/usability-of-websites-for-teenagers/) | What works for teens is what works for professionals: clean, short, built around doing. Never label anything as being for kids or beginners. |
| Young adults resent copy that talks down or tries to be cool, and "demand more evidence to support claims." | [NN/g, young adults](https://www.nngroup.com/articles/young-adults-ux/) | Every readiness number shows what it is based on. |

---

## 1b. Personality: hybrid, playful and directed

This is the middle ground the audience calls for. The sources agree that **trust has to come first and play goes on top of it, never into the parts people rely on**. In NN/g's study, trustworthiness explained about 52% of how desirable people found a brand and friendliness only about 8%. A playful, irreverent insurance sample felt friendlier but was trusted less ([NN/g, tone and users](https://www.nngroup.com/articles/tone-voice-users/)). Delight only lands once the product works ([NN/g, theory of user delight](https://www.nngroup.com/articles/theory-user-delight/), building on Aarron Walter's pyramid of needs). Our point of difference is that most professional software stops at "works" and never reaches "pleasurable". CertCity should get there.

**Voice on NN/g's four tone dimensions** ([NN/g](https://www.nngroup.com/articles/tone-of-voice-dimensions/)). The voice is constant and the tone adapts to the moment ([Mailchimp](https://styleguide.mailchimp.com/voice-and-tone/)).

| Dimension | Setting (0 = left word, 10 = right word) | Why |
|---|---|---|
| Formal ↔ casual | 6 | In NN/g's study, a casual tone beat a formal one on trust. We stay plain-spoken, not slangy. |
| Serious ↔ funny | 3 | Characters can have dry wit. There are no jokes on exam content, errors or scores ([Monzo tone of voice](https://monzo.com/tone-of-voice/)). |
| Respectful ↔ irreverent | 2 | We are never irreverent about the exam, the learner or a mistake. Irreverence is what cost the insurance sample its trust. |
| Matter-of-fact ↔ enthusiastic | 4 | Matter-of-fact by default, with enthusiasm earned at peak moments ([NN/g, peak-end rule](https://www.nngroup.com/articles/peak-end-rule/)). |

Tone words: **plain, warm, specific, dry.** Anti-tone words: **cutesy, hype, corporate, preachy.**

**Where play lives and where precision lives**

| Play | Precision |
|---|---|
| The 3D city, its people, ambient motion | Exam questions, options, explanations |
| Characters' lines and names (Fraunces with soft, slightly wonky forms at display size) | Readiness numbers and how they're worked out |
| Mission briefs, the "Up next" person, portraits in lists | Step instructions, the pinned "Your job" card |
| The end of a mission: one peak moment, gold | Errors, saving, sync, account |
| First visit, empty states | Official exam names, domains, logistics |
| Results and debriefs after a practice exam | The practice exam itself: quiet, no characters, no accents ([Duolingo English Test, "credibility first"](https://blog.englishtest.duolingo.com/lessons-from-the-big-dig/)) |

**Rules for the hybrid feel**
1. **Faces, not figures.** Show the named people of St. Louis wherever a list would otherwise be anonymous: missions, "Up next", conversations. Specific people in specific places, never generic figures, which "represent everyone and speak to no one" ([Creative Bloq on Corporate Memphis](https://www.creativebloq.com/news/corporate-memphis-style-is-dead); [Headspace's redesign away from "childish"](https://blush.design/blog/post/headspace-mindfulness-app)).
2. **Play in accents, discipline in structure.** The grid, type scale and colour budget stay strict. Personality lives in portraits, motion, character names and microcopy ([Figma web system](https://www.figma.com/blog/updating-our-web-system-for-a-new-era/); [Notion brand](https://www.notion.com/blog/the-thinking-behind-our-latest-brand-campaign)).
3. **Fraunces' wonky forms only where it is play and display-sized.** Character names in conversations qualify; the interface, numbers and instructions never do. A playful mark spreading everywhere made Codecademy look "sophomoric" ([Pentagram, Codecademy](https://www.pentagram.com/work/codecademy-1/story)).
4. **Celebrate only real changes.** Gold motion fires only when a saved number moves (a mission held, readiness up), lasts under about 1.5 s, and never fires on every answer ([Brilliant + Rive](https://rive.app/blog/how-brilliant-org-motivates-learners-with-rive-animations); [ustwo for Brilliant: "not too distracting"](https://ustwo.com/work/brilliant)).
5. **Show the basis of every readiness claim**, for example "0 of 25 objectives practised, 0 right first time" ([NN/g, young adults](https://www.nngroup.com/articles/young-adults-ux/)).
6. **Copy budget:** roughly a 6th-to-8th-grade reading level and about 25 words before the first action. Never use "kid", "newbie" or "easy" ([NN/g, teens](https://www.nngroup.com/articles/usability-of-websites-for-teenagers/)).
7. **Interface motion is quick and never bounces:** about 150–250 ms. The world can move slowly. Respect reduced motion ([NN/g, teens on heavy animation](https://www.nngroup.com/articles/usability-of-websites-for-teenagers/); [Linear UI refresh](https://linear.app/changelog/2026-03-12-ui-refresh)).
8. **Mistakes get warmth, not wit.** A wrong answer or a failed run gets plain, kind words and the way forward ([Monzo](https://monzo.com/tone-of-voice/); [Mailchimp](https://styleguide.mailchimp.com/voice-and-tone/)).

**Too childish:** a mascot or confetti on every answer, XP for reading; bouncy rounded everything with "Great job, superstar!"; wonky type spreading into data.
**Too corporate:** faceless stock figures; passive B2B-speak and walls of text; a grey card dashboard with no place, no people and no clear next step.

---

## 2. What is wrong today (measured 2026-11-26)

Measured over `app/**/*.css` and `components/**/*.css`, about 10,350 lines:

| Measure | Count | A designed system would have about |
|---|---|---|
| Distinct colour values | **2,019** | ~40 tokens |
| Distinct box-shadows | **194** | 2 |
| Distinct border-radius values | **55** | 3 |
| Font weights | **29** (400 … 900, including 520, 705, 725, 755) | 3–4 |
| Font sizes | 26 | 7 |
| `text-transform: uppercase` rules | 176 | a handful |
| Lucide icon instances | 702 | icons only where they help scanning |

"No system, only nudged values" is the deepest AI tell in the audit literature ([NN/g on AI prototypes](https://www.nngroup.com/articles/ai-prototyping/): "inconsistent margins, weak hierarchy"; [ai-slop-audit V4](ai-slop-audit.md)). It is also why the app looks like several products stitched together.

What the screens show:
- **City home:** seven floating widgets at once: wordmark, district chip, nav, a "City impact" stat triad, Today's work, the camera cluster and the ambience buttons. Each has its own cream, shadow and radius. The brightest thing on screen is an orange button labelled with an acronym ("CCDV-P"), and its white label fails WCAG contrast at **2.95:1**. On a phone the HUD covers the top quarter of the city.
- **Mission room:** the work is squeezed into a 290 px dark column with hazard tape and a yellow button. The static room takes 70% of the width. It speaks a different visual language (dark, yellow, monospace caps) from the cream city. Getting to the work takes two clicks, "Open the breaker panel" and then "Open the panel".
- **Dialogs:** each opens with three stat tiles ("0/5", "0/25", "0/25") before the content.
- **Public pages:** a dark hero card with a screenshot on the right, five identical exam cards with coloured top borders, a numbered three-card "How to prepare" row and three identical resource cards. This is the template layout the slop catalogues name first ([Laith0003 ban list](https://github.com/Laith0003/ux-skill/wiki/Anti-AI-slop-ban-list), L1–L2).

---

## 3. The system

### 3.1 Type: three families, one job each

| Role | Face | Why | Source |
|---|---|---|---|
| Display: place names, mission titles, page titles, one big number | **Fraunces** (OFL, variable; opsz auto, SOFT 50, WONK 0) | A soft Old Style in the line of Windsor, Souvenir and Cooper: the lettering of early-1900s American shopfronts and civic signs, which suits St. Louis. Optical sizing keeps it crisp small and expressive large. A display face paired with a body face is the most effective single change away from the default look. | [Fraunces repo](https://github.com/undercasetype/Fraunces); [Anthropic, frontend design skill](https://claude.com/blog/improving-frontend-design-through-skills); [Canatselis](https://world.hey.com/kostac/spot-the-slop-a-ui-designer-s-guide-to-fixing-ai-defaults-4c448c9c) |
| UI and reading | **Public Sans** (OFL, variable) | The US Web Design System's typeface. It descends from Franklin Gothic, so it reads as American and official, which is right for an exam. It is neutral and accessible by design, and not Inter. | [USWDS Public Sans](https://github.com/uswds/public-sans); [NN/g on generic AI type](https://www.nngroup.com/articles/ai-prototyping/) |
| Code, logs, IDs only | **Commit Mono** (OFL) | Quieter than Plex Mono. Code should read as material on the bench, not as decoration. | [Fontsource: Commit Mono](https://fontsource.org/fonts/commit-mono/about) |

Rules:
- **Scale:** ratio 1.25 from a 16 px body: 12 · 14 · 16 · 20 · 25 · 31 · 39. 14 is the second strand for dense UI ([Tim Brown, *More Meaningful Typography*](https://alistapart.com/article/more-meaningful-typography/)). 12 px is the floor.
- **Weights:** four only, 400, 500, 600 and 700. Hierarchy comes from weight and colour as well as size ([Apple HIG typography](https://developer.apple.com/design/human-interface-guidelines/typography); [Linear redesign](https://linear.app/now/how-we-redesigned-the-linear-ui)).
- **Measure:** 40–60 characters inside floating panels, at most 66 on pages. Body line height is 1.45 ([Butterick: line length](https://practicaltypography.com/line-length.html), [line spacing](https://practicaltypography.com/line-spacing.html); [Bringhurst 2.1.2](https://webtypography.net/2.1.2)).
- **Numbers:** `tabular-nums` on every score, count and timer ([MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/font-variant-numeric)).
- **Capitals:** sentence case everywhere. Uppercase is reserved for a rare label, with +6–8% tracking ([GOV.UK task list](https://design-system.service.gov.uk/components/task-list/): "uppercase is harder to read"; [Butterick: letterspacing](https://practicaltypography.com/letterspacing.html)).

### 3.2 Colour: roles, not hex values

The colours are built in OKLCH so steps are perceptually even ([Stripe accessible colour systems](https://stripe.com/blog/accessible-color-systems); [Linear redesign](https://linear.app/now/how-we-redesigned-the-linear-ui)). Each step has one job, following the Radix 12-step roles ([Radix](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale)):

| Role | Token | Used for | Contrast (checked) |
|---|---|---|---|
| Stone (warm neutral, sampled from the scene's limestone) | `--stone-1…12` | surfaces, borders, text | stone-12 on stone-1 **15.6:1**; stone-11 on stone-1 **5.75:1** |
| Civic green (brand and action) | `--green-3/6/9/10/11` | **the** primary button, progress, links | white on green-9 **7.8:1** |
| Signal orange | `--signal-9/11` | "this is where you go next" in the world, and live state only. Never a button fill. | signal-11 text on stone-1 **5.4:1** |
| Gold | `--gold-9/11` | earned outcomes only (a mission held) | stone-12 on gold-9 **10.6:1** |
| Red | `--red-11` | errors, always with text | **6.3:1** |

Rules:
- **One action colour.** The primary button is always green-9; there is only one per view.
- **Orange and gold each have one assigned job.** Several saturated accents competing is a named tell ([Fountain Institute](https://www.thefountaininstitute.com/blog/signs-vibe-coded-ui)), and vivid brand colour should be used sparingly ([Duolingo brand assets](https://design.duolingo.com/marketing/assets)).
- **No runtime `lighten()` or `darken()`, and no new hex values in components.** Use the tokens ([Refactoring UI, building your colour palette](https://www.refactoringui.com/previews/building-your-color-palette)).
- **Contrast:** text pairs meet WCAG 1.4.3 (4.5:1), and UI boundaries that carry meaning meet 1.4.11 (3:1) ([W3C](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)).

### 3.3 Space, radius, elevation

- **Spacing:** a 4 px base and 8 px rhythm: 4 · 8 · 12 · 16 · 24 · 32 · 48 ([spec.fm 8-pt grid](https://spec.fm/specifics/8-pt-grid)). Space inside a group is about half the space between groups ([NN/g proximity](https://www.nngroup.com/articles/gestalt-proximity/)).
- **Radius:** three tokens, 6 · 12 · 20. Nested corners are concentric: inner radius = outer radius − padding ([Cloud Four](https://cloudfour.com/thinks/the-math-behind-nesting-rounded-corners/)).
- **Elevation:** two levels. `--lift-1` is for anything resting on the 3D world. `--lift-2` is for sheets and dialogs. Shadows are tinted with the scene's shadow hue, not grey; that tinting is our inference from Linear's lightness-based elevation and the GDC note that UI colour should belong to the world's lighting ([Linear](https://linear.app/now/how-we-redesigned-the-linear-ui)).
- **No card inside a card.** Group with space and type, and keep a card for an independently interactive thing ([Polaris card](https://polaris-react.shopify.com/components/layout-and-structure/card); [Fountain Institute](https://www.thefountaininstitute.com/blog/signs-vibe-coded-ui)).

### 3.4 Motion

- **Easing:** entering uses emphasised-decelerate `cubic-bezier(.05,.7,.1,1)` at 250–400 ms. Exiting uses accelerate `cubic-bezier(.3,0,.8,.15)` at 150–200 ms. In-place changes use standard `cubic-bezier(.2,0,0,1)` ([Material motion tokens](https://raw.githubusercontent.com/material-components/material-web/main/docs/theming/motion.md) and [Android Motion.md](https://raw.githubusercontent.com/material-components/material-components-android/master/docs/theming/Motion.md)).
- **Orchestration:** one staggered reveal per screen, not the same fade on everything ([Anthropic](https://claude.com/blog/improving-frontend-design-through-skills); [Canatselis](https://world.hey.com/kostac/spot-the-slop-a-ui-designer-s-guide-to-fixing-ai-defaults-4c448c9c)). The camera and the world carry the big motion.
- **Reduced motion:** under `prefers-reduced-motion`, use opacity only, with no camera pans or scale ([MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion); [WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html)).

---

## 4. Component rules (non-negotiable)

1. **One filled primary button per view, labelled verb + noun in sentence case.** Everything else is secondary (outline) or text. ([Carbon button](https://carbondesignsystem.com/components/button/usage/), [Atlassian button](https://atlassian.design/components/button/usage), [GOV.UK button](https://design-system.service.gov.uk/components/button/))
2. **One intention, one click.** If a button opens a panel whose first control repeats the same intention, remove one of them. (Nielsen #7 and #8, [NN/g heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/))
3. **The HUD is minimal and spatial.** Building markers are spatial UI that lives in the world. Screen-plane chrome is limited to identity, location, one navigation cluster and the next thing to do. It never covers the focal building or a focused control. ([Fagerholt & Lorentzon via Game Developer](https://www.gamedeveloper.com/design/user-interface-design-in-video-games); [Pears: hide the numbers](https://www.gamedeveloper.com/design/hud-barrier-for-immersion-hide-the-numbers); [WCAG 2.4.11](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html))
4. **Numbers come as a sentence, not as stat tiles.** Show the number that matters now in a sentence, and keep the breakdown on request. ([ai-slop-audit L5](ai-slop-audit.md); [Laith0003](https://github.com/Laith0003/ux-skill/wiki/Anti-AI-slop-ban-list); [Two Point: "didn't put lots of tables on the screen"](https://www.nme.com/en_au/features/gaming-features/doing-things-the-two-point-way-3199805))
5. **Status is text.** "Not started", "In progress" and "Done" are plain text with colour paired to the word. Pills only where they can be pressed. ([GOV.UK task list](https://design-system.service.gov.uk/components/task-list/); [Material chips](https://github.com/material-components/material-web/blob/main/docs/components/chip.md))
6. **Icons only where they help scanning or are the control.** No tinted icon tiles next to every row. ([ai-slop-audit V5](ai-slop-audit.md); [Duolingo shape language](https://design.duolingo.com/illustration))
7. **Modals only for blocking decisions.** A mission's work is a full work surface, not a dialog column. ([NN/g modal vs non-modal](https://www.nngroup.com/articles/modal-nonmodal-dialog/); [Carbon modal: "consider a full page"](https://carbondesignsystem.com/components/modal/usage/); [Apple sheets: "for complex or prolonged flows, consider alternatives"](https://developer.apple.com/design/human-interface-guidelines/sheets))
8. **Check and Continue stay in a fixed place on every exercise.** Answer, check, see feedback in place, continue from the same spot. ([Fitts's law](https://lawsofux.com/fittss-law/); [Shneiderman #1 and #3](https://www.cs.umd.edu/users/ben/goldenrules.html))
9. **Labels say what you get.** No acronyms as navigation labels and no "Learn more". ([NN/g menu design](https://www.nngroup.com/articles/menu-design/); [NN/g information scent](https://www.nngroup.com/articles/information-scent/); [Mailchimp: explain acronyms](https://styleguide.mailchimp.com/writing-for-accessibility/))
10. **Targets are at least 24 px, aiming for 44.** Every interactive element has a visible focus state with 3:1 contrast. ([WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html); [Apple buttons](https://developer.apple.com/design/human-interface-guidelines/buttons))

### 4b. The work step (the standard for every desk)

Built in `components/missions/work.tsx`. First used on the catalog desk ("The cutting table"), 2026-11-26.

| Part | What it is | Rule it follows |
|---|---|---|
| Your job | The goal in one sentence. Steps folded, one tap away. Briefing button. | ~25-word budget before acting ([NN/g teens](https://www.nngroup.com/articles/usability-of-websites-for-teenagers/)); guidance stays in reach |
| Queue | "1 of 5 done" and numbered names. The current one is filled in; done ones stay visible with a tick. | Visibility of status (Nielsen #1); goal gradient |
| Card | One card: what the thing is, whose it is, its words, its details. Nothing repeated. Reference papers folded under their names. | No card inside a card; one thing at a time ([GOV.UK](https://www.gov.uk/service-manual/design/form-structure)) |
| Question | The prompt as a plain heading, directly above the moves. | Recognition over recall (Nielsen #6) |
| Moves | One button per move in a two-column grid: the kind of move in sentence case, then the name and what it does. | Status and labels as text, never uppercase ([GOV.UK task list](https://design-system.service.gov.uk/components/task-list/)) |
| Outcome | Plain words, tinted green or red, and the person's reason on a miss. No joke, no stripe. | Mistakes get warmth, not wit (§1b) |
| Readout | The day's numbers pinned at the bottom of the workspace. | Feedback in a fixed place ([Shneiderman #3](https://www.cs.umd.edu/users/ben/goldenrules.html)) |
| Surface | Quiet stone. The desk's material (mat, enamel, velvet) stays in the 3D room beside it. | Seductive details hurt learning ([Rey 2012](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8442593/)); keep work surfaces quiet ([Notion](https://www.notion.com/blog/the-thinking-behind-our-latest-brand-campaign)) |

**Acceptance check for a desk:** the question and the first row of moves are on screen without scrolling at 1440×900. About 100 words or fewer are visible before the first move. No monospace except code and IDs, no uppercase labels, no nested cards.

On the cutting table, the first screen went from about 200 words, with the moves two screens down, to about 97 words with the moves in view.

---

## 5. Information architecture (proposal; not yet decided)

- **One join key:** objects hang off the exam **objective**: missions, lessons, questions and terms. Readiness is computed objective → domain → exam ([Dan Brown, eight principles, summary](https://adellefrank.github.io/review-eight-principles-information-architecture.html); [Microsoft Learn content types](https://learn.microsoft.com/en-us/training/support/learn-content-types)).
- **The city is for doing; flat pages are for reading, comparing and arriving from search.** Nobody should have to walk to a building to check a number ([Kevin Lynch, *The Image of the City*](https://en.wikipedia.org/wiki/The_Image_of_the_City); [Wellesley open-world study: characters act as wayfinding](https://cs.wellesley.edu/~pmwh/mvmap/papers/open_world_elements/open_world_elements.html)).
- **Navigation labels say what you get.** Today the nav shows the exam code. This pass renames it **Progress**. A fuller four-item nav (City · Today · Practice · Readiness) is a separate decision.

---

## 6. Rollout

| Order | Surface | Status |
|---|---|---|
| 1 | Tokens, three faces, normalised weights (29 → 4 across every stylesheet) | **done 2026-11-26** |
| 2 | City first screen: HUD, markers, Today's work, impact line, places panel, welcome | **done 2026-11-26** |
| 3 | Mission workspace: shared chrome on all 33 desks (header and stage stepper, speech bubble, guide card, prompt, progress card), a 48vw workspace with the room centred in the remaining space, green primary buttons on every desk, the desk opening on arrival | **done 2026-11-26** |
| 3b | Desk work surfaces on the work-step standard (§4b). The catalog desk is done on all three stages (2026-11-28: layout A is its default; see `cutting-table-evaluation.md`). The other 32 desks still use their own surfaces. | in progress |
| 4 | Dialogs: one shared frame (sticky header, display-face title, bottom sheet on phones); Missions and Progress with a switch, one sentence and one meter, portraits on every mission and the "Up next" person; coverage and accuracy kept apart per domain; the exam picker naming exams in words; mission steps as a task list; the briefing card on the tokens | **done 2026-11-26** |
| 5 | Practice question and lesson screens: fixed Check and Continue; 60ch measure | |
| 6 | Public pages: replace the hero-plus-identical-cards template | |
| 7 | Remaining desk stylesheets (36 modules): move to tokens; lint for raw hex and off-scale values | |
