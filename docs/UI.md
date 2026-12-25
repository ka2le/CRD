# UI and animation design

## Required workflow and current conventions

- **The table keeps the score (25 December 2026).** The cards that matter get the
  space, everything else stays visible, and no window covers the cards in normal play.
  - *One confirm place.* The thing to press sits in the lower right corner in every
    phase, always the same size (`.table__confirm`, `--confirm-w`): Redraw/Keep, Accept,
    Battle, Skip while the battle counts, then Play again, Next round or Room controls.
    The same-screen Reveal is there too. While you draft, the same place counts the
    packs. After a battle the button wakes up a moment later (`ContinueButton`), so a
    late tap on Skip never deals a new game. Put secondary actions to its left.
  - *A player's row is that player's live score.* Name first, then stats × attacks for
    each faction with the leading one framed, the power they add up to, shield points and
    an ability the set has earned (crown, `=`, `7+`). Example: Robot `1 ×1` framed, power
    `4`, `=` for Perfect Balance. A covered hand shows no numbers. Both rows use the same
    columns; on upright phones the numbers have a line of their own beside the cards.
    From 1000px every faction and neutral damage has a fixed column. The window decides the
    columns, never what a row holds or whose turn it is, so both rows line up. The turn
    label has the exact middle from 1520px and stands by the piles below that. While you
    draft its place is kept in both rows (`turnSpace`), so no number moves when the turn
    changes. When space runs short the name shortens first, then the ability's sign and the
    shields give way; a name is always readable and the power always shows.
    The acting, counted or winning row is lit in its side colour. Light it with one rule
    and let the side set the colours: the build turns a selector list with `:has()` into
    one stronger selector, so a second rule for one side works on the dev server and loses
    in the built game. Reuse `hud/SetRow.jsx`, `hud/setSummary.js` and `hud/SideRail.jsx`.
  - *The result lands between the hands.* The count runs in each player's own row while
    both totals climb in `battle/BattleStrip.jsx`; Victory, Defeat, Draw or a name lands
    between them. The winning set gets a flat ring in its side colour and one short hop,
    and the losing set keeps its colours. In short landscape the strip stands beside the
    hands, which makes the battle cards larger. `battle/battleCount.js` holds the running
    numbers so the rest of the table does not redraw. An online room can send the same
    battle again when somebody joins, so the battle's key starts a count, never the
    result object.
  - *Sizes and spaces.* `hooks/tablePlan.js` sizes the pack or your hand first, then your
    own set, then the opponent's. Rows are balanced (five cards as 3 + 2 or 2 + 1 + 2,
    seven as 4 + 3) and the gap grows with the card, so rings and stars never touch the
    next card. Empty places are recesses in the felt and the next one to fill is edged.
    Cards that stay in a hand glide to their new places.
  Source: creator's request of December 2026 to keep the big cards, the fixed confirm
  button and the player rows, use the rows' empty space, and make alignment more
  deliberate. Check desktop, portrait, landscape, two players and Boss.

- **Keep language local and tucked away (12 December 2026).** Menu → Preferences → Language uses the existing select below the play controls in normal play, rooms and Boss. The first launch is English even on Swedish devices. Switching between English and Svenska preserves the current deal, names and room settings. Use `src/i18n.js` at display time, including in accessibility text and copied rules. Keep IDs, card definitions, recipes and names intact. Find animation targets via `data-icon` and Android Back controls by class. Source: creator’s language preference request. See `ScreenMenu.jsx`, `CardVisual.jsx` and `MainActivity.kt`.

- **Rules use the game's faces and selected deck (26 November 2026).** Use `CardVisual` for card examples and `iconSources` for both printed and UI icons. Share mode-aware descriptions through `rulesPresentation`; Help, Copy rules and inspection must include the same enabled cards and actual copy counts as Collection, including custom Monster recipes. Label reference cards by ruleset and put the active family first; Monster references include its fourth faction. Example: Critter Guard appears with its stat and shield in help, Monster Specialist prints all four factions, and 20Cards explains its locked three-hand match. Source: creator's broad consistency and code-reuse request in this chat. Verify desktop, portrait and landscape with `scripts/rules-consistency-browser-smoke.mjs`.

- **Shield Is Damage prints its full multiplier (24 November 2026).** In every Abilities Main rules variant and hand-building mode, show the existing shield × damage formula with two damage icons: each shield point gives 2 neutral power and still blocks. For example, one ordinary Shield gives 4 power; Critter Guard gives 2. Reuse `CardVisual`, `cardMeta`, `HelpSheet` and `rulesText` so played, inspected, collected and printed cards agree. Source: creator's adoption request after the 2,000-game paired Shield Is Damage test.

- **Full collection is the print set (20 November 2026).** With Testing enabled, open **Full collection** from the menu to browse or print one set for Regular Abilities+NewCards Draft and 6draft. Share copies between recipes and use their tabletop faces. For example, include the fifth basic Dragon from Draft and the ninth basic Robot from 6draft. Source: creator’s physical collection request. Reuse `CollectionSheet` and the deck builder.

- **Rules and Collection follow the current deal (20 November 2026).** Show the active mode’s hand-building instructions and deck composition in How to play, Copy rules and Collection. For example, a new Regular NC six-draft shows three Double Critters and nine basic Robots. Read the deck selection saved with the deal so older hands retain their original collection. Source: creator’s six-draft balance adoption request. Reuse `HelpSheet`, `rulesText` and `CollectionSheet`.

- **One Felix identity across supported modes (17 November 2026).** Keep the existing Felix option selected when switching between supported Draft and Regular NC 6draft modes. Route to the mode's qualified model internally; do not expose model suffixes or extra Felix menu entries. Six-draft discards and preparation use only the public opposing draft and the actor's private information. Source: creator's FelixNC6 integration request; reuse `opponentAi.js`, `felixNc6Bot.js` and `ScreenMenu`.

Read this guide at the start of every repository task. Before UI edits, inspect the
referenced live component and stylesheet; carry the same design into other modes.
When the user corrects UI, update this section in the same change with the general
convention, an example, and the source that future work should reuse. Reconcile
older descriptions elsewhere in the docs. Explicit newer user requests take priority.

- **6draft reuses normal Draft and hidden preparation (17 November 2026).** Put **6draft** beside Draft and Discard in the normal mode selector. Six alternating packs lead to a private **Discard 1** action using the existing red hand markers and bottom-right dock button; selecting another card replaces the selection. Both hands become private after the last pick and stay private through preparation. Example: six picks → one set aside → five starting cards, before Draw 2 or other preparation. Set-aside cards are separate from discard/Recycle, revealed by the **Set aside** pile only once battle resolution starts. Reuse `draftMode.js`, `App.jsx`, `HandArea` and `ScreenMenu`; source: creator's 6draft request, 16–17 November. Verify `scripts/6draft-browser-smoke.mjs` at desktop, portrait and landscape.

- **Boss totals are part of the rows (13 November 2026, latest correction).**
  One small damage box spans both player rows and contains only the combined team
  total; align the boss total beneath it in the same column. Keep this structure
  on desktop, portrait and landscape. Retain each participant's calculation, but
  do not reserve an empty formula line for an unmodified boss score. Example:
  player scores 3 and 0 share a `3` damage box; the boss's `8` is aligned below.
  There is no separate Team equation underneath. Pocket is immediate: tap Pocket,
  then a highlighted card to commit; keep Cancel in the dock without an Accept
  step. Source: creator's two annotated follow-up screenshots and explicit Pocket
  correction, 13 November. Reuse `boss/BossScores.jsx`, `BossScores.css` and
  `BossBattle.jsx`; verify `scripts/boss-test-prep-browser-smoke.mjs` and
  `scripts/boss-pocket-browser-smoke.mjs`.
- **Boss cards get the available space (13 November 2026).** Keep result ledgers
  compact, with formulas beside the faction cells when they fit. On desktop and
  phone landscape, place the boss portrait/acquired cards beside the result
  panel, with both player hands below. In short landscape, put player identity,
  faction/damage and Pocket beside each hand. Narrow hands use the shared fitted
  card grid so available height reveals every card without overlap; wide hands
  retain a single row. Example: a five-card portrait hand can use 3 + 2, rather
  than covering neighboring artwork. Final totals grow in normal layout, leaving
  the equals sign unobscured. Remove the top boss-name/progress heading and corner
  question-mark button; **Boss rules** belongs inside the existing menu. Keep the
  menu clear of all cards. Source: creator's annotated landscape/portrait images
  and follow-up in the 13 November mobile Boss UI task; implementation in
  `boss/BossBattle.jsx`, `BossBattle.css`, `menu/ScreenMenu.jsx`; responsive checks
  in `scripts/boss-responsive-browser-smoke.mjs`. This supersedes the earlier
  Boss-only overlapping-row preference and second-header-line placement.
- **Normal NC Draft is the reference flow for Boss mode (13 November 2026).**
  Reuse Abilities Main + New Cards components and interactions. Pocket is a tiny
  face-up `Pile` beside its owner's name, with an empty slot before reserving a
  card. Tapping it immediately highlights eligible pack/hand targets; select a
  card to exchange immediately, or Cancel from the dock. Do not add a preview
  sheet and a second “Choose a card” step. The reserve remains visible, inactive,
  after its exchange window closes. Source: `board/Pile.jsx`, `BossBattle.jsx`.
- **Faction selection follows the cards.** As in `App.jsx` and
  `useGameSession.js`, highlight eligible cards after specials; one eligible
  faction selects directly and multiple factions open `FactionChoices`.
  Boss keeps those shared choices in a reserved band above the relevant hand,
  so both players can prepare independently without covering either hand.
  Neutral/empty hands get all legal choices. A single Main type / Choose faction
  control replaces the duplicate tiny faction-icon strip. Required discards use
  `HandArea`'s red discard markers, matching normal preparation.
- **Show every participant's Abilities breakdown at the result.** Player 1,
  Player 2 and the boss each get the regular `TabletopResolution` ledger row:
  faction stats and damage, neutral damage, committed faction, bonus, shields
  and final damage. Merge the team total into a box spanning the two player rows.
  Use actual committed scores,
  including pooled team shields against the boss; never reselect a faction for
  display. Reuse the regular count-up runner in Player 1 / Player 2 / boss order,
  with fast-forward, skip and the existing Battle animation preference.
  Example: Robot damage `2 + 3 − 4 = 1`, followed by the other player's
  row and the boss row. Sources: `battle/TabletopResolution.jsx`,
  `boss/BossScores.jsx`, `game/tabletopResolution.js`. Check
  `scripts/boss-draft-parity-browser-smoke.mjs` at desktop, portrait and landscape.
- **Reuse established UI.** Match existing multiplayer/player-bar controls before
  introducing a new layout or explanation. Keep cards unobscured by action controls.
- **Turn identity is compact and centered.** Use the boxed multiplayer rail label
  (`.side-rail__turn` in `src/components/hud/SideRail.css`; markup in `SideRail.jsx`)
  in the bottom row for same-screen co-op, with just **Name’s Turn**. Example:
  **Player 2’s Turn**. Put required targeting/discard guidance separately; do not
  append “pick a card” or other instructions to the turn label.
- **One current player, one highlighted name.** Emphasize only the named player's
  label beside their hand. Multiple players being allowed to act does not mean
  highlighting both as current. In separate-pack co-op, use the next pending
  picker as the visual turn cue while retaining either-player-first input. During
  prep, use the hand whose confirmation is currently selected.
- **Related actions belong together in the dock.** Put a secondary action directly
  beside its primary action in one button group. The co-op latest-pick exchange is
  **swap icon + Switch latests**, immediately beside **Absorb**. Use the existing
  `SvgIcon name="swap"`. Keep the wording short; “picks” and “Free” do not belong
  on this button. Explain timing/cost in help if needed. Do not overlay it on the
  draft cards or absorption highlights. Keep the two buttons adjacent on phones;
  move other dock content to another row when space is tight.
- **Player-specific decisions stay with that player's hand.** Use the regular
  faction choices over the relevant hand, including neutral-only/zero damage;
  personal tools remain in that player's strip. Card stars and rings must remain
  visible outside the card and hand containers.
- **Review actual layout.** Check desktop, phone portrait and phone landscape,
  including initial/next turn, preparation, and the Absorb action group. Verify
  centered turn text, exactly one current-name highlight, adjacent related buttons,
  and unobscured cards. Examples live in `src/components/boss/BossBattle.jsx` and
  `BossBattle.css`; browser coverage is `scripts/boss-shared-ui-browser-smoke.mjs`.

Feedback incorporated 12 November 2026: a verbose left-aligned turn instruction,
simultaneous current-player highlights, and a “Switch latest picks · Free” overlay
on draft cards were rejected. The conventions above replace those presentations.

Normal play uses NC and the Regular deck. The Testing switch appears before the Battle section. Battle-rule choices, opponent-card visibility, Wild deck and Test deck appear only with Testing enabled. Turning Testing off restores the normal rules, redealing only if the effective setup changes. Older non-testing saved setups migrate to NC; new online rooms also use normal NC settings.

> Naming policy (2026-10-22): **Abilities = `abilities-main`** (formerly Abilities v2). The original is **Abilities Prototype** (`abilities-prototype`), hidden and excluded from balance testing unless explicitly requested. Generic tabletop requests mean main; Threshold must be named explicitly. Historical raw IDs/paths remain unchanged. See [ruleset naming policy](RULESET_NAMES.md).

2026-10-21: the top and bottom rails are now edge-to-edge bars (square ends, one border towards the table, safe-area padding inside); only the play zones keep the side inset and a max width of 1500px, or 165% of the window height on large screens. Tapping the deck opens the Collection (every card in the game); with Testing on it opens the Test deck, and both sheets show a Collection ⇄ Test deck switch (arrow keys or Tab flip). After a battle the loser's cards keep their colours; with Testing on a rewind button in the dock replays the deal from the start of preparation with the same hands and deck order. Online rooms add emotes (see `MULTIPLAYER.md`).

2026-10-20: the toggle became a **Battle / Threshold / Abilities** selector; 2026-10-21 adds **Abilities v2**, Reconfigure markers (tooltip counts exchanged Robot stat pips / attack units), Dragon extra-stat markers and Critter tie eligibility (Abilities shows Adapt and Overwhelming as small markers in the score formula; Perfect Balance is the bonus term). 2026-10-19 addition: Menu → **Tabletop battle** is a persisted toggle for either Draft or Discard. Cards show the mode's power and no hourglasses. Rails show each set's live numbers before battle; help and inspect explain the current rules. After preparation, eligible cards highlight when a main damage type needs commitment; a multi-class card offers its eligible types. Tabletop battle shows each side's **power + bonus − shields** in its own row and both totals between the hands, without HP or timing lanes. Zero shield/bonus terms disappear; bonus uses broken hearts instead of a star, and an unmodified score displays just its final damage. See `TABLETOP_MODE.md` for rules and approved special conversions.

Added 2026-10-18 with the table redesign. Rules logic is unchanged. This file describes how the player-facing table is laid out and animated.

## Principles

- The cards carry the information. The UI adds only what the cards can't show: whose turn it is, totals, health, timing and progress.
- Use symbols, colour, position and motion before labels. Use short verb labels for primary actions and existing icons for secondary controls. Add concise secondary labels where the current conventions or user request call for them.
- Teaching is opt-in: long-press or right-click any card to inspect it, and Menu → How to play opens a visual timing sheet.
- Mobile portrait comes first, and every layout fits the screen with no page scroll.

## Installed app

- **Android uses the existing table fullscreen (1 December 2026).** The native
  wrapper in `android/` presents the same game with no browser bar or extra home
  screen, using the existing CRD launcher art. Hide the browser-only fullscreen
  button in Android builds; swipe reveals Android's system bars. Back dismisses
  the current overlay before backgrounding the game, and rotation preserves the
  live hand. Keep controls clear of cutouts and the keyboard in both orientations.
  Source: creator's request for a fullscreen Android browser wrapper like the
  other apps; reuse `ScreenMenu`, `Sheet`, `CardInspect` and the existing table.
- The web app manifest requests `fullscreen` display for installed PWA launches. Browsers that do not support that display mode may fall back to their closest supported app window mode.

## Visual language

- Draft turns appear in the middle of the existing player bars: **Your turn** in the bottom bar or **[opponent name]'s turn** in the top bar, with brass/rose styling and directional arrows where space allows. The acting side's bar has a stronger tinted edge and background. Between packs the bottom label says **Next pack**; viewers see the active player's name. The label uses no pack space, so draft cards keep their full fit area. On upright phones it shares the outer line with the name and the buttons, and the faction numbers have their own line; landscape names truncate to keep the center clear.

- Style follows the app icon: "classy poker meets minimalist sci-fi meets fantasy battle". Midnight navy felt with a faint brass hex weave (`--hex`), champagne/brass ink (`--brass`), muted jewel tones, flat colour and real drop shadows instead of glows/bloom.
- Type: Cinzel (`--display`) for titles, result banner and primary buttons; Manrope (`--font`) for UI; DM Mono (`--mono`) for numbers.
- Class colours are muted jewel tones: Critter `--critter` (sage), Robot `--robot` (steel blue), Dragon `--dragon` (copper), each with a `-deep` variant matching the icon's card backs. Shield is pale blue, preparation specials lilac, damage oxblood red.
- Side colours: you are brass (`--player`), the opponent is dusty rose (`--opponent`). Each HUD rail has a thin side-coloured tab, and the acting side's rail gets a tinted edge (no glow).
- Cards are nearly square-cornered (`--card-round`, 3.5% of width) and borderless. A flat ring just outside the card (`.card__frame`) appears only for states: selected/focus (brass), discard (red), firing (class colour, gradient for multi-class via `getCardAccents` in `card/cardMeta.js`), targetable/ready (pulsing), AI-eyed (rose).
- Damage orbs are drawn as poker chips; buttons and panels use small radii (5-12px).
- Icons are the card art's silhouette PNGs, used as CSS masks (`ui/GameIcon.jsx`) so they can be tinted. The extra UI glyphs (menu, swords, skip and so on) are inline SVG.
- Printed card icons scale with the card through container query units (`cqw`), like ink on a physical card.

## Table layout (`App.jsx`, `App.css`)

The table is a 5-row grid: opponent rail, opponent hand, centre, your hand, your rail (the dock). Which centre is used depends on the phase:

| Layout | When | Centre | Hands |
| --- | --- | --- | --- |
| `draft` | Draft picking | `PackArea` fit grid (3+2 on phones, 1×5 on wide screens) | Both hands are rows with recessed empty places; yours is the larger one |
| `focus` | 5 Hand Discard passes, and preparation in both modes | Your hand as a large fit grid | Opponent hand is a row |
| `battle` | Battle | `BattleStrip` with both totals and the outcome (`BattleArena` for the timed rules) | Both hands are fit grids that share the space equally |

Card size is computed, not set by breakpoints (`hooks/useFitLayout.js`):

- `computeGridFit` picks the balanced rows that give the largest card for N cards in a box; on a tie it prefers more columns.
- `planHandRows` (`hooks/tablePlan.js`) shares what is left between the two small hands.
- `computeRowFit` sizes a row for 5 slots and overlaps extra cards like a held hand. All card icons sit on the left edge, so they stay visible when cards overlap.

## HUD

- **Rails** (`hud/SideRail.jsx`): name, then the set's live numbers (`SetRow`), whose turn it is in the middle, and that side's piles and buttons to the right. The timed rules show stat totals and average damage, and in battle a 21-segment health bar, a shield badge, hit numbers and blocked numbers.
- **Opponent rail:** Invite and room buttons, and the menu.
- **Dock:** the redraws left in Discard mode, the deck pile, the discard pile (tap to browse it in a sheet), and the confirm place with the primary action or the pack count.
- **Score card** (`overlay/ScoreSheet.jsx`): four visible cards: two Threshold and two Abilities (`abilities-main`) layouts. The active tabletop family appears first, and each card labels its ruleset. Main cards use real card faces and show Win Ties, Perfect Balance+3 before shields, Dragon7+ total power→one extra stat and shield tabs−1/−1/0. Monsters adds its fourth faction with shield cost−1 and no faction bonus. Prototype components and artwork remain in source but are not mounted. Cards fit a grid on desktop and a swipe carousel on phones. Digital combat is unaffected.
- **Pack:** the card the AI is about to take gets a rose reticle once the deal has landed. On desktop, hovering a pack card shows the change in your average damage per round.

## Animations

- **Battle count** (`battle/tabletopResolutionRunner.js`): icons fly from the cards to the row of the player who is being counted, faction by faction, then the ability and the enemy's shields. The totals between the hands climb along. Large signs (`=`, `7+`, the crown) stay inside the window. The runner is shared with Boss, which keeps its own score panel.

- **Shuffle** (`board/ShuffleIntro.jsx`): a riffle in the centre at each new game, after which the deck settles into its pile. Timing lives in `hooks/dealTiming.js`, and game flow waits for it (the AI's first pick is delayed until the deal has landed).
- **Deal:** cards enter from the deck pile face down and flip face up, staggered (`enterFrom` on `CardButton`, using WAAPI).
- **Zone changes** (for example the hand moving from the dock to the centre, or into battle): cards FLIP from their last on-screen rect (`card/cardRects.js`).
- **Flights** (`animation/CardMotionContext.jsx`): picks and discards arc, scale to the destination card size, and can flip. Draft masks and suppression keep their earlier behaviour.
- **Discard mode:** marked cards shrink and tilt inside their own place and tint red. On submit they fly to the pile, and replacements deal in from the deck.
- **Battle, timed rules:** each action card's hourglasses fill as rounds pass and fire when full. The firing card lunges and shows its burst value, a class-coloured damage orb flies to the enemy health bar, and the segments flash before draining. A lane strip shows which classes fire this round. Fast-forward (2.5×) and skip are available. At the end the defeated hand greys out and a result banner appears (the eye button dismisses it so you can look at the board).

`--impact-ms` (derived from the round interval) keeps the orbs, health drain and hit numbers in sync at any speed.

Tabletop 2× card print: `2 × star` (supplied `card icons/star.png`, served from the existing optimized icon asset). Replaces BONUS text; result-formula bonuses continue to use broken hearts.

Shortcut and Chameleon are tabletop-only collection/deck entries with the creator's optimized artwork. Shortcut prints forward arrow → star. Chameleon prints the three faction icons separated by slashes; tapping it during preparation opens FactionPicker with three large colored stat icons. Selecting one commits the whole hand's main faction, shows the chosen card frame and permits Battle. Copy-target mode takes precedence. The same picker handles tied multi-class cards. Dev previews: ?scenario=chameleon and ?scenario=shortcut&at=result.

## Online flow (2026-10-20)

Normal startup remains immediate AI play. Create a room/Invite sits next to the menu; invitation links join automatically with a remembered random editable name. Open rooms auto-seat the first guest and start the match. Names, online dots and room wins sit beside the two hands. In phone landscape (`max-height: 520px`) they sit inline before the stats rather than on their own row, so the rails stay at their unnamed height and the cards get the space. Room controls show members, requests, privacy, kick/seat-viewer and disconnect actions. Viewers need approval and cannot change gameplay. Both names stand by their totals in the result; the playing seats read Victory/Defeat, while viewers and same-screen players read who won. See `MULTIPLAYER.md`.

Room controls use a globe connection icon, and the share button is labeled Invite. Online Discard allows both seats to choose concurrently: submitting locks your choice and shows Waiting until both players have submitted; neither hand refills early.

Online UI polish (2026-10-20, later): a single **Invite** button (person-plus icon) always does the same thing — create a room if needed and copy the link — with inline Copied feedback; there is no separate Create room label. A globe button with the online count (and a request badge) opens the Room sheet. Names show as plain text with a small pencil; tap to edit inline (Enter/leave saves, Esc cancels) both beside your hand and in the sheet. Room sheet sections: status, join requests, invite link card (Copy/Share), players, Ask before people join switch, Close/Leave room. Menu item: Play online (no room) / Room & players. Source: `src/components/hud/RoomButtons.jsx`, `hud/PlayerIdentity.jsx` (`NameEditor`), `overlay/RoomSheet.jsx`.
