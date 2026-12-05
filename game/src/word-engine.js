export const PUZZLES = [
  { start: "cold", target: "warm", par: 4, words: ["cold", "cord", "card", "ward", "warm"], opening: "Today’s little walk: turn a chill into a welcome.", hint: "The middle pair shares its last three letters." },
  { start: "mind", target: "kind", par: 2, words: ["mind", "kind"], opening: "A small change can make a thought gentler.", hint: "Change the first letter to reach the target." },
  { start: "head", target: "tail", par: 5, words: ["head", "heal", "teal", "tell", "tall", "tail"], opening: "A face takes the long way round to the other end.", hint: "The first step changes the last letter." },
  { start: "late", target: "love", par: 3, words: ["late", "lane", "lone", "love"], opening: "Turn a missed hour into a feeling.", hint: "Try a road, then let one vowel drift." },
  { start: "read", target: "road", par: 1, words: ["read", "road"], opening: "A story can take the scenic route to fun.", hint: "One letter is all it takes to leave the page." },
  { start: "game", target: "fine", par: 5, words: ["game", "gate", "late", "lane", "line", "fine"], opening: "A game can turn into a good day, one letter at a time.", hint: "Keep the last two letters fixed for your first hop." },
  { start: "lamp", target: "fire", par: 5, words: ["lamp", "limp", "lime", "line", "fine", "fire"], opening: "Light takes a few careful steps to find its spark.", hint: "02, 04, 03, 01, 03." },
  { start: "cane", target: "game", par: 4, words: ["cane", "cave", "gave", "game"], opening: "A garden tool wanders into a new pastime.", hint: "Change one letter at each turn; the last step changes the first." },
  { start: "hand", target: "cure", par: 5, words: ["hand", "hard", "card", "care", "cure"], opening: "A hand of cards finds its way toward a remedy.", hint: "Change positions 03, 01, 04, then 01." },
  { start: "king", target: "bank", par: 5, words: ["king", "ring", "rang", "rank", "bank"], opening: "A crown takes a strange route to a place by the water.", hint: "Change positions 01, 04, 03, then 01." }
];

export const COMMON_WORDS = new Set(`about above actor admit adult after again agent agree ahead alarm album alien align alive allow alone along altar alter amend among anger angle ankle apart apple apply apron arena argue arise array arrow aside asset audio avoid awake award aware awful bacon badge badly baker basic beach beard beast began begin being below bench berry birth black blade blame blank blast blend bless blind block blood bloom board boast bonus boost booth bound brain brand brave bread break brick bride brief bring broad broke brown brush build bunch burst cable camel candy canoe cargo carry case cash cast catch cause cave cedar chain chair chalk charm chart chase cheap check chess chest chief child chill china choir choke chose chunk cigar civic civil claim clap claw clean clear clerk clever click climb clock close cloth clown coach coast cocoa color could count court cover craft crane crash crawl cream creek crime crisp cross crowd crown cure curve daily dance dated dealt death delay depth devil diary digit dirty dodge doing donor doubt dozen draft drama dream dress drink drive drop drum eagle early earth eight elder elect elite email empty enemy enjoy enter entry equal error essay event every exact exist extra faith false fancy fast fault favor feast fence fetch field fifth fifty fight final fine fire first fixed flame flash fleet floor flour focus force frame fresh fried front fruit game gate giant given glass globe glory goad going gold grace grade grain grant graph grass grave great green greet grief grind group grown guard guess guest guide habit hand happy hard hardy head heal heart heavy hedge hence honey honor human humor ideal image imply index inner input ivory judge juice kind king knife known label labor lamp lane large laser late laugh layer lead leaf learn lease leave legal level light likely lime limit limp line load loaf loan local lodge logic lone lonely loose love lucky magic major maker march marsh match maybe medal media mercy metal meter might mind minor model money month moral motor mouse movie music naive naked nerve never night noise north noted novel nurse occur ocean offer often olive once onset orbit order other owner paint panel paper party peace penny phase photo piano piece pilot pinch pitch place plain plane plant plate point poetry porch pound power press price print proof proud prove pulse queen quick quiet quite radio raise rang range rank rapid ratio read ready rebuild replay reset ribbon ridge ring river road roast robot rough round route royal ruler sadly same save scene score scout sense serve seven shade shaft shape share sharp sheet shelf shell shift shine shiny shirt shock shone shore short shot show shown sight since skill sleep slice slide slope slow small smart smile smoke solve sound south space spare spark speak speed spend spice split sport stack stage stain stare start state steal steam steel stick still stone store storm story strip sugar sunny super taken taste teach teeth terms theme there thick thing think third those three throw thumb tiger tight time tire title toad today token told tooth topic total touch tower trace train trait treat trend trial trick tried trunk truth twice under union until upper upset usable usual value video visit voice ward warm watch water wheel where white whole whose width windy witch woman world worry worth write wrong youth zebra`.split(/\s+/));

export function differenceCount(from, to) {
  if (from.length !== to.length) return Infinity;
  let differences = 0;
  for (let index = 0; index < from.length; index += 1) differences += from[index] === to[index] ? 0 : 1;
  return differences;
}

export function describeMove(from, to) {
  const index = [...from].findIndex((letter, position) => letter !== to[position]);
  return { index, before: from[index], after: to[index] };
}

export function isLegalMove(from, to, puzzle, path) {
  const changedAt = describeMove(from, to).index;
  const previousWord = path.length > 1 ? path[path.length - 2] : null;
  const previousChangedAt = previousWord === null ? -1 : describeMove(previousWord, from).index;
  return /^[a-z]+$/.test(to)
    && to.length === puzzle.start.length
    && from !== to
    && differenceCount(from, to) === 1
    && changedAt !== previousChangedAt
    && (puzzle.words.includes(to) || COMMON_WORDS.has(to))
    && !path.includes(to);
}

export function getDailyPuzzle(date = new Date()) {
  const day = Math.floor(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / 86400000);
  const index = ((day % PUZZLES.length) + PUZZLES.length - 1) % PUZZLES.length;
  return { ...PUZZLES[index], index };
}

export function getPuzzleResultText(path, puzzle) {
  const moves = path.length - 1;
  const moveLabel = (count) => `${count} ${count === 1 ? "move" : "moves"}`;
  return moves < puzzle.par
    ? `You found a shorter route: ${moveLabel(moves)} where the card allowed ${moveLabel(puzzle.par)}. Each turn made a new word.`
    : `You arrived in ${moveLabel(moves)}. One small change at a time, and the meaning made its own journey.`;
}

export function validatePuzzleCatalog() {
  return PUZZLES.every((puzzle) => puzzle.words[0] === puzzle.start
    && puzzle.words[puzzle.words.length - 1] === puzzle.target
    && new Set(puzzle.words).size === puzzle.words.length
    && puzzle.par >= puzzle.words.length - 1
    && puzzle.words.slice(1).every((word, index) => isLegalMove(puzzle.words[index], word, puzzle, puzzle.words.slice(0, index + 1))));
}

export function getPuzzleCount() {
  return PUZZLES.length;
}

export function getPuzzleAt(index) {
  return PUZZLES[((index % PUZZLES.length) + PUZZLES.length) % PUZZLES.length];
}

export function getPuzzleMeta(puzzle) {
  return { start: puzzle.start, target: puzzle.target, par: puzzle.par, index: puzzle.index ?? PUZZLES.indexOf(puzzle) };
}

export function getPuzzleRouteMove(puzzle, index) {
  return { from: puzzle.words[index], to: puzzle.words[index + 1] };
}

export function getDailyPuzzleDateKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

export function getPuzzleDifficulty(puzzle) {
  return puzzle.par <= 2 ? "QUICK" : puzzle.par <= 5 ? "STEADY" : "SCENIC";
}

export function getPuzzleResultBadge(path, puzzle) {
  return path.at(-1) === puzzle.target ? "ARRIVED" : path.length - 1 >= puzzle.par ? "OUT OF MOVES" : "IN PROGRESS";
}

export function getPuzzleScore(path, puzzle) {
  return Math.max(0, puzzle.par - (path.length - 1));
}

export function getPuzzleProgress(path, puzzle) {
  const moves = path.length - 1;
  return { moves, par: puzzle.par, remaining: Math.max(0, puzzle.par - moves) };
}

export function getPuzzleStatus(path, puzzle) {
  if (path.at(-1) === puzzle.target) return "complete";
  if (path.length - 1 >= puzzle.par) return "out-of-moves";
  return "in-progress";
}

export function isLegalRoute(path, puzzle) {
  return path[0] === puzzle.start && path.every((word, index) => index === 0 || isLegalMove(path[index - 1], word, puzzle, path.slice(0, index)));
}

export function getMoveFeedback(from, to) {
  const change = describeMove(from, to);
  return `${from} → ${to}: letter ${change.index + 1} changed from “${change.before}” to “${change.after}”.`;
}

export function getPuzzleDescription(puzzle) {
  return `${puzzle.start} → ${puzzle.target} in ${puzzle.par} moves`;
}

export function getPuzzleRouteText(puzzle) {
  return puzzle.words.join(" → ");
}

export function getPuzzleHint(puzzle) {
  return puzzle.hint;
}

export function getPuzzleOpening(puzzle) {
  return puzzle.opening;
}

export function getGameRules() {
  return { changedLetters: 1, sameLength: true, mustBeWord: true, repeatWords: false };
}

export function getGameControls() {
  return { submit: "Enter", edit: "Backspace", pause: "Escape" };
}
