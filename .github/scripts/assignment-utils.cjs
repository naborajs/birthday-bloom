/**
 * Shared helpers for issue assignment intent detection, countdown formatting,
 * repository-scoped PR reference matching, and FIFO waitlist tracking.
 */

const WAITLIST_ENTRY_RE = /<!--\s*waitlist-entry:([A-Za-z0-9-]+)\s*-->/g;
const WAITLIST_CONSUMED_RE = /<!--\s*waitlist-consumed:([A-Za-z0-9-]+)\s*-->/g;

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Strip fenced code blocks, inline code spans, and quoted reply lines so
 * mentions inside docs or quotes never trigger assignment actions.
 */
function stripNoise(rawBody = '') {
  const withoutBlocks = String(rawBody)
    .replace(/```[\s\S]*?```/g, ' ')
    .split(/\r?\n/)
    .filter((line) => !line.trimStart().startsWith('>'))
    .join('\n')
    .replace(/`[^`]*`/g, ' ');

  // Scan once rather than applying several quote regexes to the same input.
  // An unmatched opener only consumes the remainder of its line, so malformed
  // comments cannot make the scanner repeatedly revisit a long suffix.
  let output = '';
  for (let index = 0; index < withoutBlocks.length;) {
    const char = withoutBlocks[index];
    const previous = withoutBlocks[index - 1] || '';
    const opener = char === '"' || char === '“' ||
      (char === "'" && (!previous || /[\s([{]/.test(previous)));
    if (!opener || (char === '"' && /\d/.test(previous))) {
      output += char;
      index++;
      continue;
    }

    const closer = char === '“' ? '”' : char;
    let cursor = index + 1;
    while (cursor < withoutBlocks.length && withoutBlocks[cursor] !== '\n') {
      if (withoutBlocks[cursor] === '\\' && cursor + 1 < withoutBlocks.length) {
        cursor += 2;
        continue;
      }
      if (withoutBlocks[cursor] === closer) break;
      cursor++;
    }
    if (cursor < withoutBlocks.length && withoutBlocks[cursor] === closer) {
      output += ' ';
      index = cursor + 1;
    } else {
      output += withoutBlocks.slice(index, cursor);
      index = cursor;
    }
  }
  return output.trim();
}

/**
 * Classify a human issue comment into:
 * - 'unassign': explicit /unassign command
 * - 'assign': explicit /assign command or clear first-person claim/PR intent
 * - 'none': opinion, suggestion, question about someone else, or negated mention
 */
function classifyCommentIntent(rawBody, { isMaintainer = false } = {}) {
  const cleanBody = stripNoise(rawBody);
  if (!cleanBody) return 'none';

  const hasExplicitUnassign = /^[^\S\r\n]*\/unassign[^\S\r\n]*$/im.test(cleanBody);
  if (hasExplicitUnassign) return 'unassign';

  const hasExplicitAssign = /^[^\S\r\n]*\/assign[^\S\r\n]*$/im.test(cleanBody);
  if (hasExplicitAssign) return 'assign';

  // Maintainers discussing an issue shouldn't trigger natural-language auto-replies.
  if (isMaintainer) return 'none';

  // Ignore negation of an actual assignment claim, but do not let an unrelated
  // limitation (for example, "I can't run tests") cancel a separate claim.
  const clauses = cleanBody
    .split(/\b(?:but|however|although|yet)\b|[.!?;]+/i)
    .flatMap((part) => {
      const lines = part.split(/\r?\n/);
      const grouped = [];
      for (const line of lines) {
        const previous = grouped[grouped.length - 1];
        if (previous && /\b(?:don'?t|do not|cannot|can'?t|won'?t|shouldn'?t)\s*$/i.test(previous)) {
          grouped[grouped.length - 1] = `${previous} ${line}`;
        } else {
          grouped.push(line);
        }
      }
      return grouped;
    });

  // Require first-person intent or a standalone claim/PR-incoming sentence.
  const requestPatterns = [
    /\b(can|could|may)\s+i\s+(please\s+)?(take|work on|fix|handle|pick up|grab|tackle)\s+(this|it|this issue)\b/i,
    /\bi('?d| would)\s+like\s+to\s+(take|work on|fix|handle|pick up|grab|tackle)\s+(this|it|this issue)\b/i,
    /\bi\s+want\s+to\s+(take|work on|fix|handle|pick up|grab|tackle)\s+(this|it|this issue)\b/i,
    /\bi\s+can\s+(take|work on|fix|handle|pick up|tackle)\s+(this|it|this issue)\b/i,
    /\b(please\s+)?assign\s+(this(\s+issue)?|it)\s+to\s+me\b/i,
    /\b(please\s+)?assign\s+me\b/i,
    /\bcount\s+me\s+in\b/i,
    /\bi('?m| am)\s+interested\s+in\s+(working on|taking|fixing|this issue)\b/i,
    /\b(i'?m|i am)\s+(currently\s+)?working\s+on\s+(this|it)\b/i,
    /\b(i'?ll|i will)\s+(take|work on|fix)\s+(this|it)\b/i,
    /(?:\bi(?:'?m|\s+am|'ll|\s+will)\s+|(?:^|[.!?]\s+))(?:submitting|opening|raising|sending|creating|preparing)\s+(?:a\s+)?(?:draft\s+)?pr\b/i,
    /\bi('?ll| will)\s+(submit|open|raise|send|create)\s+(?:a\s+)?(?:draft\s+)?pr\b/i,
    /(?:^|[.!?]\s+)(?:my\s+)?pr\s+(?:is\s+)?(?:incoming|shortly|coming soon|on the way)\b/i,
  ];

  const isNegatedRequest = (clause) =>
    /\b(don'?t|do not|never|shouldn'?t|no need to|not|won'?t|cannot|can'?t)\s+(?:auto[- ]?)?(?:assign|take|taking|work|working|fix|fixing|submit|submitting|open|opening|raise|raising|send|sending)\b/i.test(clause)
  // Read claims in order: an unrelated earlier limitation must not cancel a
  // later offer, but an explicit later withdrawal must cancel an earlier one.
  let claimIntent = 'none';
  for (const clause of clauses) {
    if (isNegatedRequest(clause)) {
      claimIntent = 'none';
    } else if (requestPatterns.some((re) => re.test(clause))) {
      claimIntent = 'assign';
    }
  }
  return claimIntent;
}

/**
 * Returns true if a PR title or body references issue `#issueNumber` in `owner/repo`
 * (matches unqualified `#N` and qualified `owner/repo#N`, rejects `other/repo#N`).
 */
function prReferencesIssue(pr, issueNumber, owner, repo) {
  const text = `${pr?.title || ''}\n${pr?.body || ''}`;
  const num = escapeRegex(issueNumber);
  const fullRepo = owner && repo ? `${escapeRegex(owner)}/${escapeRegex(repo)}` : null;

  // Match optional `owner/repo` prefix directly before `#N`
  const refRe = new RegExp(`([A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+)?#${num}\\b`, 'gi');
  let m;
  while ((m = refRe.exec(text)) !== null) {
    const qualifier = m[1];
    if (!qualifier) return true;
    if (fullRepo && new RegExp(`^${fullRepo}$`, 'i').test(qualifier)) return true;
  }
  return false;
}

/**
 * Format hours remaining until earliest auto-unassignment in a concise readable form.
 */
function formatTimeRemaining(hoursLeft) {
  if (!Number.isFinite(hoursLeft) || hoursLeft <= 1) {
    return 'less than an hour';
  }
  const rounded = Math.ceil(hoursLeft);
  if (rounded >= 24) {
    const days = Math.floor(rounded / 24);
    const hrs = rounded % 24;
    return hrs > 0 ? `~${days}d ${hrs}h` : `~${days}d`;
  }
  return `~${rounded}h`;
}

/**
 * Estimate remaining hours before an assignee can be released, accounting for both
 * the warning deadline and the mandatory grace period after a warning comment.
 */
function estimateReleaseHours(
  lastActivityMs,
  comments,
  assignee,
  { warnAfterHours = 48, unassignAfterHours = 72, nowMs = Date.now() } = {}
) {
  const msPerHour = 1000 * 60 * 60;
  const minGraceHours = Math.max(24, unassignAfterHours - warnAfterHours);

  const warnings = (comments || [])
    .filter(
      (c) =>
        c.user?.type === 'Bot' &&
        c.body?.includes('<!-- 48-hour-warning -->') &&
        c.body?.includes(`@${assignee}`)
    )
    .map((c) => new Date(c.created_at || 0).getTime())
    .filter((ts) => Number.isFinite(ts));

  const lastWarningMs = warnings.length > 0 ? Math.max(...warnings) : null;
  const activeWarningMs = lastWarningMs && lastWarningMs > lastActivityMs ? lastWarningMs : null;

  const baseReleaseMs = lastActivityMs + unassignAfterHours * msPerHour;
  const warningReleaseMs = activeWarningMs
    ? activeWarningMs + minGraceHours * msPerHour
    : Math.max(nowMs, lastActivityMs + warnAfterHours * msPerHour) + minGraceHours * msPerHour;

  return (Math.max(baseReleaseMs, warningReleaseMs) - nowMs) / msPerHour;
}

/**
 * Extract active FIFO waitlist usernames from bot comments posted on an issue.
 * Uses both explicit `<!-- waitlist-consumed:<user> -->` markers and GitHub `assigned`
 * events so direct/manual assignments also consume earlier waitlist entries.
 */
function extractWaitlist(comments = [], { excludeUsers = [], minTimestampMs = 0, events = [] } = {}) {
  const excluded = new Set(excludeUsers.map((u) => String(u).toLowerCase()));
  const lastConsumedAt = new Map();

  const recordConsumed = (login, ts) => {
    if (!login || !Number.isFinite(ts)) return;
    const key = login.toLowerCase();
    if (!lastConsumedAt.has(key) || ts > lastConsumedAt.get(key)) {
      lastConsumedAt.set(key, ts);
    }
  };

  for (const c of comments) {
    if (c.user?.type !== 'Bot' || !c.body) continue;
    const ts = new Date(c.created_at || 0).getTime();
    if (ts < minTimestampMs) continue;
    WAITLIST_CONSUMED_RE.lastIndex = 0;
    let m;
    while ((m = WAITLIST_CONSUMED_RE.exec(c.body)) !== null) {
      recordConsumed(m[1], ts);
    }
  }

  for (const ev of events || []) {
    if (ev.event !== 'assigned' || !ev.assignee?.login) continue;
    const ts = new Date(ev.created_at || 0).getTime();
    if (ts >= minTimestampMs) recordConsumed(ev.assignee.login, ts);
  }

  const ordered = [];
  const seen = new Set();
  const sorted = [...comments].sort(
    (a, b) => new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime()
  );

  for (const c of sorted) {
    if (c.user?.type !== 'Bot' || !c.body) continue;
    const ts = new Date(c.created_at || 0).getTime();
    if (ts < minTimestampMs) continue;
    WAITLIST_ENTRY_RE.lastIndex = 0;
    let m;
    while ((m = WAITLIST_ENTRY_RE.exec(c.body)) !== null) {
      const login = m[1];
      const key = login.toLowerCase();
      const consumedTs = lastConsumedAt.get(key);
      if (excluded.has(key) || seen.has(key) || (consumedTs !== undefined && consumedTs >= ts)) {
        continue;
      }
      seen.add(key);
      ordered.push(login);
    }
  }

  return ordered;
}

/**
 * Compute last activity timestamp for a given assignee using assignment events
 * and comments authored by that assignee (ignoring bots).
 */
function getLastAssigneeActivityMs(assignee, events = [], comments = [], fallbackCreatedAt = 0) {
  const assignedTimes = events
    .filter((ev) => ev.event === 'assigned' && ev.assignee?.login === assignee)
    .map((ev) => new Date(ev.created_at).getTime());

  const commentTimes = comments
    .filter((c) => c.user?.login === assignee)
    .map((c) => new Date(c.created_at).getTime());

  const all = [...assignedTimes, ...commentTimes].filter((n) => Number.isFinite(n));
  if (all.length > 0) return Math.max(...all);
  return fallbackCreatedAt ? new Date(fallbackCreatedAt).getTime() : Date.now();
}

module.exports = {
  stripNoise,
  classifyCommentIntent,
  prReferencesIssue,
  formatTimeRemaining,
  estimateReleaseHours,
  extractWaitlist,
  getLastAssigneeActivityMs,
};
