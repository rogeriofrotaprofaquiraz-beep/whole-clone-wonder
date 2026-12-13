# Architecture

- Use courseModules for stable question IDs and weighted grading.

- Team multiplayer races are an objective layer across all game routes: snapshot approved class-team members, use server receipt times and teacher-reviewed claims, derive speed standings from approved claims, and never convert speed points to wallet coins; this supports printable/manual games without trusting client completion flags.
- Scope minigame checkpoints by race ID when the disputa URL parameter is present so race attempts never overwrite solo progress.
- Adventure rewards are credited atomically per server-created journey and round (cycle*15+era) through answer_adventure_round, whose correct slot is answerSlot in src/lib/adventureProgress.ts; resets reuse the journey so replaying an era cannot pay twice, and completion never pays again. Adventure wardrobe purchases use adventure_equip_item and shared saved avatar equipment; historical silhouettes adapt per era without clearing owned items.

- Load deployment-specific CSS from src/styles.css through src/index.css so the requested stylesheet is included in the application.

- Use dnd-kit with a dedicated drag handle for structure reordering; it supports pointer, touch, and keyboard interaction without interfering with editable fields.
- Parse pasted topic lists through the shared parseTopicList utility; it preserves line order and meaningful topic numbering while removing list markers.
- Use the shared slideGroups utility to identify module groups and apply group header images; persist the image in each slide's header so editor previews and published student slides render the same asset without a separate configuration table.
- Keep topic management inside the question bank; group by area and canonical topic using questionTopics, and update topic and legacy lesson together when moving questions so game filters stay aligned.
- All format-compatible questions are shared across games; game labels do not exclude questions, because the student's assigned course disciplines determine the bank.
- Disciplines are rows in question_disciplines mapped to a chem_area; chem_questions.discipline stores the key so disciplines stay editable while games keep filtering by area.
- Use studentQuestions and atomic server reservations for individual question selection; course_question_disciplines and teacher-managed student_game_courses define eligibility, and student_question_history prevents cross-game/device repeats.
- Bind code-room access to game_session_participants and team_members.user_id; local saved names or team IDs never establish authorization.
- Private storage reads require owner_id or a server-validated administrator; shared course and hero media are delivered through their published signed links, not unrestricted bucket listing.
- Render profile and gallery portraits through HeroPortrait so uploaded videos play as videos instead of broken images, while selected generated images retain priority.
- Share elemental hero art direction between player-avatar and administrator generation through a function-local shared prompt helper so both preserve chemical identity and user appearance consistently.
- Use the shared subtopicTree utility for nested course subtopics (children at any depth); editor, student view and slides all read the same tree so numbering stays consistent.
- Show automatic subtopic numbers only when the title has no typed outline number (subtopicLabel/hasOwnNumber); teacher-typed numbering is kept as data, so it must not be duplicated.

- Keep lesson slides and bank question snapshots in one ordered slide_deck; carry course discipline context into the picker and retain source IDs so bank edits do not silently change published lessons.

- Keep module completion and read-only review in the slide player, independent of legacy final-screen settings, so removing the legacy view never deletes slides or answers.
- Derive subtopic checklist rows from the shared tree and persist completion by node ID in presentation settings, so reordering and renaming preserve checks without copying the structure.
- Submit school registration and class membership atomically through submit_school_registration; retain invitation codes across sign-in so QR invitations survive account creation.
- Use school_class_visible for class reads to avoid recursive class/member policies while retaining the existing visibility rules.
- Reuse CourseQuestionBank in course material and performance management so both edit the same course_question_disciplines links.
- Courses and question-bank disciplines are one list: courses.discipline_key links each course to its own discipline, and database triggers create, rename and remove the pair together, so Material dos Cursos and the teacher panel never drift; a discipline owned by a course is deleted only by deleting the course.
- Keep classroom-game content in src/lib/classroomGames.ts; Minijogos Runner generates one seeded challenge per saved index for bounded-memory endless play; ?jogo= links select games.
- Bounded classroom boards use ContinuousRound inside their existing GameScope to continue without losing setup or repaying completed stages; printable sheets use .print-area.
- Store teacher-authored Detective cases in detective_cases with staff-owner writes and authenticated reads; validate content on both client and database, and merge it with built-in cases through the same Runner so saved cases retain the existing gameplay and rewards.
- Use the shared StudyFiltersPanel and StudyFilters for bank-backed game setup, with class grade taking priority over age-based suggestions; Aventura dos Elementos is not bank-backed: its challenge is combinationQuestion (join the era resources, name the product) so questions always match the collected items. It uses Three.js directly, builds resource models and their UI thumbnails from src/game/render/adventureModels.ts so world and bench look identical, reuses saved avatar colors and keeps fire/torch rules in src/game/sim/adventureSurvival.ts. Dev checks use [data-scene-ready] and window.__adventure.state/setTime/moveTo/sim.
- Persist solo game state through GameCheckpoint and explicitly named useGameState/useGameMemo hooks; scope fresh matches and rounds with GameScope so snapshots resume per authenticated owner without mixing decks or re-paying a restored result. Live rooms remain server-authoritative.
- Read the school list for registration through registration_schools (names only); the schools table and teacher Detective cases are readable only via school_visible/detective_case_visible so signed-up accounts cannot list owners or other teachers' cases.
- Every path that writes questions (bank import, CSV/JSON importers, editor, AI generators) resolves the answer through supabase/functions/_shared/answerOptions (index, letter A–E or option text) and rejects letter-only alternatives, so a bare letter is never stored as an option.

- Aventura rounds continue after the table is complete (src/lib/adventureProgress.ts); later cycles reuse eras with harder questions. Minerals need hits with a hand stone or pick and trees need the axe, handled in AdventureWorld; the avatar and era costumes live in src/game/render/adventureAvatar.ts.
- AdventureTechnologyTree develops one canonical technology per answered round before era travel; revealElements always follows ELEMENT_HISTORY order, and technology progress never spends resources or grants wallet rewards.
- gameExperience owns local, per-account XP milestones; award through gameStats or useGameFinish, never both for the same result; adventure uses server-credited journey/round IDs so resets cannot reaward XP or coins.
- GameProfessor lives in the shared GameExperience view and reacts to presentation metadata on XP events or gameFeedback events; stickers never grant rewards or replace the player's avatar, so feedback remains independent of game rules.
- Equipment objectives use adventureEquipment and adventure.equipment checkpoints, gated by all related discoveries; conceptual assemblies and history records stay separate from the canonical technology chain and rewards to preserve existing journeys.
