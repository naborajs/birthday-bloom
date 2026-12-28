import fs from 'fs';
import path from 'path';

// 1. Validate Environment
const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.error('Error: GITHUB_TOKEN environment variable is required.');
  process.exit(1);
}

const repository = process.env.GITHUB_REPOSITORY;
if (!repository) {
  console.error('Error: GITHUB_REPOSITORY environment variable is required.');
  process.exit(1);
}
const [owner, repo] = repository.split('/');

const eventPath = process.env.GITHUB_EVENT_PATH;
if (!eventPath) {
  console.error('Error: GITHUB_EVENT_PATH environment variable is required.');
  process.exit(1);
}
const event = JSON.parse(fs.readFileSync(eventPath, 'utf8'));
const eventName = process.env.GITHUB_EVENT_NAME || '';

// 2. Load Configuration
const configPath = path.join(process.cwd(), '.github/automation.config.json');
if (!fs.existsSync(configPath)) {
  console.error(`Error: Configuration file not found at ${configPath}`);
  process.exit(1);
}
const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));

// Labels exclusively managed (added/removed) by this script.
// Manual maintainer/issue labels are never deleted.
const EXCLUSIVE_LABELS = new Set([
  'pr-level:trivial',
  'pr-level:beginner',
  'pr-level:intermediate',
  'pr-level:advanced',
  'pr-level:major',
  'first-time-contributor',
  'returning-contributor',
  'status:draft',
  'status:needs-review',
  'status:ci-failing',
  'status:merge-conflict',
]);

// 3. Helper Functions
async function apiRequest(apiPath, method = 'GET', body = null) {
  const url = `https://api.github.com${apiPath}`;
  const options = {
    method,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'User-Agent': 'birthday-bloom-pr-triage',
      'X-GitHub-Api-Version': '2022-11-28',
    },
  };
  if (body) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  const res = await fetch(url, options);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(
      `GitHub API failed: ${method} ${apiPath} -> ${res.status} ${res.statusText}\n${text}`
    );
  }
  if (res.status === 204) return null;
  return res.json();
}

async function apiPaginate(apiPath, perPage = 100, maxPages = 10) {
  const sep = apiPath.includes('?') ? '&' : '?';
  const items = [];
  for (let page = 1; page <= maxPages; page++) {
    const batch = await apiRequest(`${apiPath}${sep}per_page=${perPage}&page=${page}`);
    if (!Array.isArray(batch) || batch.length === 0) break;
    items.push(...batch);
    if (batch.length < perPage) break;
  }
  return items;
}

function globToRegex(pattern) {
  let p = pattern;
  p = p.replace(/\*\*/g, '___GLOBSTAR___');
  p = p.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  p = p.replace(/\*/g, '[^/]*');
  p = p.replace(/___GLOBSTAR___/g, '.*');
  return new RegExp('^' + p + '$');
}

function matchGlob(filePath, pattern) {
  return globToRegex(pattern).test(filePath);
}

function getTurnaroundEstimate(complexity) {
  switch (complexity) {
    case 'pr-level:trivial':
      return '**5 - 15 minutes** (Trivial change)';
    case 'pr-level:beginner':
      return '**30 minutes - 1 hour** (Small change)';
    case 'pr-level:intermediate':
      return '**1 - 2 hours** (Standard review)';
    case 'pr-level:advanced':
      return '**1 - 2 days** (Thorough review)';
    case 'pr-level:major':
      return '**2 - 3 days** (Major architectural update)';
    default:
      return '**Standard review time**';
  }
}

async function createCheckRun(headSha, name, status, conclusion, output) {
  try {
    await apiRequest(`/repos/${owner}/${repo}/check-runs`, 'POST', {
      name,
      head_sha: headSha,
      status,
      conclusion,
      output,
    });
  } catch (err) {
    console.warn(`Could not publish check run "${name}":`, err.message);
  }
}

async function resolvePullNumber() {
  if (process.env.PR_NUMBER && /^\d+$/.test(process.env.PR_NUMBER.trim())) {
    return Number(process.env.PR_NUMBER.trim());
  }
  if (event.pull_request?.number) {
    return event.pull_request.number;
  }
  const wr = event.workflow_run;
  if (wr) {
    if (wr.event !== 'pull_request' && wr.event !== 'pull_request_target') {
      console.log(`workflow_run event is "${wr.event}" (not a PR). Skipping.`);
      return null;
    }
    if (Array.isArray(wr.pull_requests) && wr.pull_requests.length > 0) {
      return wr.pull_requests[0].number;
    }
    // Fork PRs often have an empty workflow_run.pull_requests array.
    // Look up PRs associated with the head SHA instead.
    if (wr.head_sha) {
      try {
        const associated = await apiRequest(
          `/repos/${owner}/${repo}/commits/${wr.head_sha}/pulls`
        );
        const openMatch = associated.find((p) => p.state === 'open') || associated[0];
        if (openMatch?.number) return openMatch.number;
      } catch (err) {
        console.warn('Associated PR lookup by SHA failed:', err.message);
      }
      // Fallback: search open PRs matching the head SHA
      try {
        const openPRs = await apiPaginate(`/repos/${owner}/${repo}/pulls?state=open`, 100, 3);
        const shaMatch = openPRs.find((p) => p.head?.sha === wr.head_sha);
        if (shaMatch?.number) return shaMatch.number;
      } catch (err) {
        console.warn('Open PR scan fallback failed:', err.message);
      }
    }
  }
  return null;
}

// 4. Main Triage Mode
async function runPRMode() {
  const pullNumber = await resolvePullNumber();
  if (!pullNumber) {
    console.log('No matching pull request found for this event. Exiting gracefully.');
    process.exit(0);
  }

  console.log(`Processing PR #${pullNumber} in ${owner}/${repo} (event=${eventName})...`);

  // A. Fetch current detailed PR info
  const pr = await apiRequest(`/repos/${owner}/${repo}/pulls/${pullNumber}`);
  if (pr.state !== 'open') {
    console.log(`PR #${pullNumber} is ${pr.state}. Skipping triage.`);
    process.exit(0);
  }

  const additions = pr.additions || 0;
  const deletions = pr.deletions || 0;
  const changedFilesCount = pr.changed_files || 0;
  const title = pr.title || '';
  const headSha = pr.head?.sha;
  const isDraft = Boolean(pr.draft);
  const author = pr.user?.login || 'unknown';
  const authorType = pr.user?.type || 'User';
  const totalLines = additions + deletions;
  const ciConclusion = event.workflow_run?.conclusion || null; // null on requested, 'success'/'failure'/etc. on completed
  const ciAction = event.action || '';

  // B. Check Exemptions
  const exemptions = config.exemptions || {};
  const exemptedUsers = exemptions.users || [];
  const exemptedRoles = exemptions.roles || [];
  const isBot = authorType === 'Bot' || exemptedUsers.includes(author);
  let isExempt = isBot;

  if (!isExempt) {
    try {
      const perm = await apiRequest(
        `/repos/${owner}/${repo}/collaborators/${encodeURIComponent(author)}/permission`
      );
      if (exemptedRoles.includes(perm.permission)) isExempt = true;
    } catch {
      // Non-collaborators return 403/404 with GITHUB_TOKEN; ignore gracefully.
    }
  }

  // C. Fetch all changed files (paginated)
  let files = [];
  try {
    files = await apiPaginate(`/repos/${owner}/${repo}/pulls/${pullNumber}/files`, 100, 10);
  } catch (error) {
    console.error('Failed to fetch changed files:', error.message);
  }
  const filePaths = files.map((f) => f.filename);

  // D. Security & Quality Checks (run on initial open/sync, not redundantly on failure re-check)
  let failedChecks = false;
  const runGuards = !isExempt && ciAction !== 'completed';

  if (runGuards && headSha) {
    // 1. Spam Guard
    const maxOpenPRs = config.prs?.maxOpen || 5;
    const prsList = await apiPaginate(`/repos/${owner}/${repo}/pulls?state=open`, 100, 5);
    const authorOpenPRs = prsList.filter((p) => p.user?.login === author);
    if (authorOpenPRs.length > maxOpenPRs) {
      await createCheckRun(headSha, 'Spam Guard', 'completed', 'action_required', {
        title: 'PR Limit Exceeded',
        summary: `You currently have ${authorOpenPRs.length} open PRs (maximum allowed: ${maxOpenPRs}). Please finish or close an existing PR before opening more.`,
      });
      failedChecks = true;
    } else {
      await createCheckRun(headSha, 'Spam Guard', 'completed', 'success', {
        title: 'PR Limit OK',
        summary: `Author has ${authorOpenPRs.length}/${maxOpenPRs} open PRs.`,
      });
    }

    // 2. Forbidden Files & Lockfiles
    const violations = [];
    const forbiddenPatterns = config.protections?.forbiddenPaths || [];
    for (const pattern of forbiddenPatterns) {
      const regex = new RegExp(pattern);
      const matched = filePaths.filter((f) => regex.test(f));
      if (matched.length > 0) {
        violations.push(`Forbidden paths modified: ${matched.join(', ')}`);
      }
    }

    if (config.protections?.lockfiles?.requireSourceChange) {
      const lockfilePairs = config.protections?.lockfiles?.pairs || {};
      for (const [lock, source] of Object.entries(lockfilePairs)) {
        if (filePaths.includes(lock) && !filePaths.includes(source)) {
          violations.push(`Modified \`${lock}\` without modifying \`${source}\`.`);
        }
      }
    }

    if (violations.length > 0) {
      await createCheckRun(headSha, 'File Guard', 'completed', 'action_required', {
        title: 'Suspicious File Modifications',
        summary: `The following rules were triggered:\n\n${violations.map((v) => `- ${v}`).join('\n')}\n\nMaintainer review is required.`,
      });
      failedChecks = true;
    } else {
      await createCheckRun(headSha, 'File Guard', 'completed', 'success', {
        title: 'File Checks Passed',
        summary: 'No forbidden files or mismatched lockfiles detected.',
      });
    }
  }

  // E. Determine Labels to Apply
  const desiredExclusive = new Set();
  const additiveLabels = new Set();

  // 1. PR Complexity Level (inclusive <= bounds)
  const { trivial, beginner, intermediate, advanced } = config.complexityLevels;
  let detectedLevel = 'pr-level:major';
  if (totalLines <= trivial.maxLines && changedFilesCount <= trivial.maxFiles) {
    detectedLevel = 'pr-level:trivial';
  } else if (totalLines <= beginner.maxLines && changedFilesCount <= beginner.maxFiles) {
    detectedLevel = 'pr-level:beginner';
  } else if (totalLines <= intermediate.maxLines && changedFilesCount <= intermediate.maxFiles) {
    detectedLevel = 'pr-level:intermediate';
  } else if (totalLines <= advanced.maxLines && changedFilesCount <= advanced.maxFiles) {
    detectedLevel = 'pr-level:advanced';
  }
  desiredExclusive.add(detectedLevel);

  // 2. PR Type (conventional commit title first, then path heuristics)
  let detectedType = null;
  const ccRegex = /^(\w+)(?:\(.+?\))?!?\s*:\s*(.+)$/;
  const titleMatch = title.match(ccRegex);
  if (titleMatch) {
    const rawType = titleMatch[1].toLowerCase();
    for (const [typeName, prefixes] of Object.entries(config.typeMapping || {})) {
      if (prefixes.includes(rawType)) {
        detectedType = typeName;
        break;
      }
    }
  }

  if (!detectedType) {
    let maxScore = 0;
    for (const [typeName, patterns] of Object.entries(config.typePathHeuristics || {})) {
      let score = 0;
      for (const pattern of patterns) {
        for (const filePath of filePaths) {
          if (matchGlob(filePath, pattern)) score++;
        }
      }
      if (score > maxScore) {
        maxScore = score;
        detectedType = typeName;
      }
    }
  }
  if (detectedType) additiveLabels.add(detectedType);

  // 3. PR Areas
  const detectedAreas = [];
  for (const [areaName, patterns] of Object.entries(config.areaMapping || {})) {
    const matched = patterns.some((pattern) => filePaths.some((fp) => matchGlob(fp, pattern)));
    if (matched) {
      detectedAreas.push(areaName);
      additiveLabels.add(areaName);
    }
  }

  // 4. Contributor Status (skip bots)
  if (!isBot) {
    let contributorStatus = 'first-time-contributor';
    try {
      const searchResult = await apiRequest(
        `/search/issues?q=${encodeURIComponent(`is:pr is:merged author:${author} repo:${owner}/${repo}`)}`
      );
      if (searchResult.total_count > 0) contributorStatus = 'returning-contributor';
    } catch {
      // Keep default safely
    }
    desiredExclusive.add(contributorStatus);
  }

  // 5. Status Labels
  const currentPRLabels = (pr.labels || []).map((l) => l.name);
  let readyForReReview = false;
  let lastChangesRequestedMs = 0;
  let latestCommitMs = 0;

  // Check if contributor pushed new commits after a maintainer requested changes
  if (!isBot && !isDraft && currentPRLabels.includes('status:changes-requested')) {
    try {
      const reviews = await apiPaginate(
        `/repos/${owner}/${repo}/pulls/${pullNumber}/reviews`,
        100,
        5
      );
      const commits = await apiPaginate(
        `/repos/${owner}/${repo}/pulls/${pullNumber}/commits`,
        100,
        5
      );

      for (const r of reviews) {
        if (r.user?.type === 'Bot' || exemptedUsers.includes(r.user?.login)) continue;
        if ((r.state || '').toUpperCase() === 'CHANGES_REQUESTED' && r.submitted_at) {
          const ts = new Date(r.submitted_at).getTime();
          if (ts > lastChangesRequestedMs) lastChangesRequestedMs = ts;
        }
      }

      for (const c of commits) {
        const rawDate = c.commit?.committer?.date || c.commit?.author?.date;
        if (rawDate) {
          const ts = new Date(rawDate).getTime();
          if (ts > latestCommitMs) latestCommitMs = ts;
        }
      }

      if (lastChangesRequestedMs > 0 && latestCommitMs > lastChangesRequestedMs) {
        readyForReReview = true;
      }
    } catch (err) {
      console.warn('Could not check re-review commit timestamps:', err.message);
    }
  }

  const hasChangesRequested =
    currentPRLabels.includes('status:changes-requested') && !readyForReReview;
  const hasApproved = currentPRLabels.includes('status:approved');
  const hasReviewDecision =
    hasApproved || currentPRLabels.includes('status:ready-to-merge') || hasChangesRequested;

  if (isDraft) {
    desiredExclusive.add('status:draft');
  } else if (ciConclusion === 'failure' || ciConclusion === 'timed_out') {
    desiredExclusive.add('status:ci-failing');
  } else if (!failedChecks && !hasReviewDecision) {
    desiredExclusive.add('status:needs-review');
  }

  if (pr.mergeable_state === 'dirty') {
    desiredExclusive.add('status:merge-conflict');
  }

  if (failedChecks) {
    additiveLabels.add('status:changes-requested');
  }

  // F. Sync Labels on GitHub (never delete manual labels except resolved status transitions)
  const allDesired = new Set([...desiredExclusive, ...additiveLabels]);

  const labelsToRemove = currentPRLabels.filter(
    (name) => EXCLUSIVE_LABELS.has(name) && !desiredExclusive.has(name)
  );
  // Also preserve current status:ci-failing if CI status wasn't computed yet
  const finalRemovals =
    ciAction === 'completed' || isDraft
      ? [...labelsToRemove]
      : labelsToRemove.filter((name) => name !== 'status:ci-failing');

  if (readyForReReview && !failedChecks && currentPRLabels.includes('status:changes-requested')) {
    if (!finalRemovals.includes('status:changes-requested')) {
      finalRemovals.push('status:changes-requested');
    }
  }

  // Keep status:ready-to-merge synced when CI completes on an approved PR
  if (hasApproved && !isDraft) {
    const hasConflict = pr.mergeable_state === 'dirty';
    if (
      ciConclusion === 'success' &&
      !failedChecks &&
      !hasConflict &&
      !currentPRLabels.includes('status:ready-to-merge')
    ) {
      allDesired.add('status:ready-to-merge');
    } else if (
      (ciConclusion === 'failure' || ciConclusion === 'timed_out' || hasConflict || failedChecks) &&
      currentPRLabels.includes('status:ready-to-merge') &&
      !finalRemovals.includes('status:ready-to-merge')
    ) {
      finalRemovals.push('status:ready-to-merge');
    }
  }

  const labelsToAdd = [...allDesired].filter((name) => !currentPRLabels.includes(name));

  for (const labelToRemove of finalRemovals) {
    try {
      await apiRequest(
        `/repos/${owner}/${repo}/issues/${pullNumber}/labels/${encodeURIComponent(labelToRemove)}`,
        'DELETE'
      );
    } catch (err) {
      console.warn(`Could not remove label "${labelToRemove}":`, err.message);
    }
  }
  if (labelsToAdd.length > 0) {
    await apiRequest(`/repos/${owner}/${repo}/issues/${pullNumber}/labels`, 'POST', {
      labels: labelsToAdd,
    });
  }

  // F2. Check linked issues for conflicts or missing in-progress label
  const linkedIssueNumbers = new Set();
  const referencedIssueNumbers = new Set();
  const linkText = `${title}\n${pr.body || ''}`;
  const linkRegex = /(?:closes|fixes|resolves)\s+#(\d+)/gi;
  let linkMatch;
  while ((linkMatch = linkRegex.exec(linkText)) !== null) {
    const num = Number(linkMatch[1]);
    linkedIssueNumbers.add(num);
    referencedIssueNumbers.add(num);
  }
  const refRegex = /(?:part of|refs|related to)\s+#(\d+)/gi;
  let refMatch;
  while ((refMatch = refRegex.exec(linkText)) !== null) {
    referencedIssueNumbers.add(Number(refMatch[1]));
  }

  const linkedIssueWarnings = [];
  if (!isBot && linkedIssueNumbers.size > 0) {
    for (const issueNum of linkedIssueNumbers) {
      try {
        const linkedIssue = await apiRequest(`/repos/${owner}/${repo}/issues/${issueNum}`);
        if (!linkedIssue || linkedIssue.pull_request || linkedIssue.state !== 'open') continue;

        const humanAssignees = (linkedIssue.assignees || []).filter(
          (a) => a.type !== 'Bot' && !exemptedUsers.includes(a.login)
        );
        const assignedToOther = humanAssignees.filter((a) => a.login !== author);
        if (assignedToOther.length > 0 && !humanAssignees.some((a) => a.login === author)) {
          const owners = assignedToOther.map((a) => `@${a.login}`).join(', ');
          linkedIssueWarnings.push(
            `#${issueNum} is currently assigned to ${owners} — please confirm in the issue thread to avoid duplicate work.`
          );
        } else {
          const issueLabels = (linkedIssue.labels || []).map((l) => l.name);
          if (!issueLabels.includes('status: in-progress')) {
            await apiRequest(`/repos/${owner}/${repo}/issues/${issueNum}/labels`, 'POST', {
              labels: ['status: in-progress'],
            });
          }
        }
      } catch (err) {
        console.warn(`Could not inspect linked issue #${issueNum}:`, err.message);
      }
    }
  }

  // G. Post or Update a Single PR Dashboard Comment (skip bots like Dependabot)
  if (isBot) {
    console.log(`Skipping dashboard comment for bot PR #${pullNumber} (${author}).`);
    return;
  }

  const typeDisplay = detectedType ? `\`${detectedType}\`` : '_None_';
  const levelDisplay = `\`${detectedLevel}\``;
  const reviewTimeBinDisplay = getTurnaroundEstimate(detectedLevel);

  let ciDisplay = 'Running...';
  if (ciConclusion === 'success') ciDisplay = 'Passing';
  else if (ciConclusion === 'failure' || ciConclusion === 'timed_out') ciDisplay = 'Failing (see Checks tab)';
  else if (ciConclusion === 'cancelled') ciDisplay = 'Cancelled';

  const bodyText = pr.body || '';
  const hasTemplateSections =
    /PR Information|Type of Change/i.test(bodyText) &&
    /Contributor Checklist/i.test(bodyText);
  const hasLinkedIssue = referencedIssueNumbers.size > 0;
  const touchesUI = detectedAreas.includes('area:frontend') || detectedAreas.includes('area: 3d-webgl');
  const hasVisualEvidence = /!\[.*\]\(.*\)|<img\s|<video\s|user-attachments\/assets/i.test(bodyText);

  let templateNote = '';
  const missingItems = [];
  if (!hasTemplateSections) missingItems.push('the [PR template](https://github.com/' + owner + '/' + repo + '/blob/main/.github/pull_request_template.md)');
  if (!hasLinkedIssue) missingItems.push('a linked issue (`Closes #<number>` or `Part of #<number>`)');
  if (touchesUI && !hasVisualEvidence) missingItems.push('before/after screenshots for the UI change');
  if (missingItems.length > 0) {
    templateNote = `\n> Quick note: please update your PR description with ${missingItems.join(', ')}.\n`;
  }

  let notices = '';
  if (linkedIssueWarnings.length > 0) {
    notices += `\n> [!NOTE]\n> **Linked issue check**: ${linkedIssueWarnings.join(' ')}\n`;
  }
  if (detectedLevel === 'pr-level:advanced' || detectedLevel === 'pr-level:major') {
    notices += `\n> [!WARNING]\n> **Large PR**: ${totalLines} lines across ${changedFilesCount} files — review may take a little longer.\n`;
  }
  if (pr.mergeable_state === 'dirty') {
    notices += `\n> [!CAUTION]\n> **Merge conflict**: Please rebase or merge \`main\`.\n`;
  }
  if (failedChecks) {
    notices += `\n> [!WARNING]\n> **Action required**: Check the **Checks** tab for details.\n`;
  }

  const commentMarkdown = `<!-- pr-automation-bot-comment -->
Thanks for the PR, @${author}!

| Files | Diff | Type | Size | CI | Review |
| :--- | :--- | :--- | :--- | :--- | :--- |
| \`${changedFilesCount}\` | \`+${additions}/-${deletions}\` | ${typeDisplay} | ${levelDisplay} | ${ciDisplay} | ${reviewTimeBinDisplay} |
${templateNote}${notices}
<sub>Automated checks: Vercel preview & CodeRabbit review run automatically below.</sub>`;

  let existingCommentId = null;
  let alreadyPingedForSha = false;
  const reReviewMarker = headSha ? `<!-- re-review-ping:${headSha} -->` : null;
  try {
    const comments = await apiPaginate(
      `/repos/${owner}/${repo}/issues/${pullNumber}/comments`,
      100,
      5
    );
    for (const c of comments) {
      if (c.body && c.body.includes('<!-- pr-automation-bot-comment -->')) {
        existingCommentId = c.id;
      }
      if (reReviewMarker && c.body && c.body.includes(reReviewMarker)) {
        alreadyPingedForSha = true;
      }
    }
  } catch (err) {
    console.warn('Could not list comments:', err.message);
  }

  if (existingCommentId) {
    await apiRequest(`/repos/${owner}/${repo}/issues/comments/${existingCommentId}`, 'PATCH', {
      body: commentMarkdown,
    });
  } else {
    await apiRequest(`/repos/${owner}/${repo}/issues/${pullNumber}/comments`, 'POST', {
      body: commentMarkdown,
    });
  }

  if (readyForReReview && reReviewMarker && !alreadyPingedForSha) {
    await apiRequest(`/repos/${owner}/${repo}/issues/${pullNumber}/comments`, 'POST', {
      body: `${reReviewMarker}\n@${author} pushed new commits after review feedback — flipped back to \`status:needs-review\` for @${owner}.`,
    });
  }
  console.log(`Updated PR #${pullNumber} triage dashboard successfully.`);
}

runPRMode().catch((error) => {
  console.error('Fatal error running PR triage script:', error);
  process.exit(1);
});
