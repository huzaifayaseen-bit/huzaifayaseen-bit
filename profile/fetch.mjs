import { mkdir, writeFile, rename } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { config, cache, assertValid, isoDay, offset } from './data.mjs';

const repoFields = `repositories(first: 50, after: $after, ownerAffiliations: [OWNER], privacy: PUBLIC,
    orderBy: {field: NAME, direction: ASC}) {
    nodes { id isFork stargazerCount languages(first: 50) {
      edges { size node { name } } pageInfo { hasNextPage endCursor }
    } }
    pageInfo { hasNextPage endCursor }
  }`;

export const queries = {
  profile: `query Profile($login: String!, $from: DateTime!, $to: DateTime!, $after: String) {
    user(login: $login) {
      login followers { totalCount }
      contributionsCollection(from: $from, to: $to) {
        totalCommitContributions totalPullRequestContributions totalIssueContributions
        contributionCalendar { totalContributions weeks {
          contributionDays { date contributionCount contributionLevel }
        } }
      }
      ${repoFields}
    }
  }`,
  repos: `query Repos($login: String!, $after: String) { user(login: $login) { ${repoFields} } }`,
  languages: `query Languages($id: ID!, $after: String!) {
    node(id: $id) { ... on Repository { languages(first: 100, after: $after) {
      edges { size node { name } } pageInfo { hasNextPage endCursor }
    } } }
  }`,
};

async function graphql(query, variables) {
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      'Content-Type': 'application/json',
      'User-Agent': 'profile-squares',
    },
    signal: AbortSignal.timeout(45000),
    body: JSON.stringify({ query, variables }),
  });
  if (!response.ok) throw new Error(`GitHub returned HTTP ${response.status}`);
  const result = await response.json();
  if (result.errors?.length) throw new Error(result.errors.map((e) => e.message).join(' | '));
  return result.data;
}

export async function collect(login, request = graphql, now = new Date()) {
  const to = isoDay(now);
  const first = offset(to, -364);
  const { user } = await request(queries.profile, {
    login,
    from: first + 'T00:00:00Z',
    to: now.toISOString(),
    after: null,
  });
  if (!user) throw new Error(`No GitHub user found for ${login}`);
  const c = user.contributionsCollection;
  const levels = ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE'];
  const days = c.contributionCalendar.weeks
    .flatMap((w) => w.contributionDays)
    .filter((d) => d.date >= first && d.date <= to)
    .map((d) => ({ date: d.date, count: d.contributionCount, level: levels.indexOf(d.contributionLevel) }))
    .sort((a, b) => a.date.localeCompare(b.date));
  const bytes = new Map();
  let page = user.repositories,
    stars = 0,
    repos = 0;
  while (true) {
    for (const repo of page.nodes) {
      repos++;
      stars += repo.stargazerCount;
      if (repo.isFork) continue;
      let langs = repo.languages;
      while (langs) {
        for (const { node, size } of langs.edges) bytes.set(node.name, (bytes.get(node.name) ?? 0) + size);
        if (!langs.pageInfo.hasNextPage) break;
        langs = (await request(queries.languages, { id: repo.id, after: langs.pageInfo.endCursor })).node
          .languages;
      }
    }
    if (!page.pageInfo.hasNextPage) break;
    page = (await request(queries.repos, { login, after: page.pageInfo.endCursor })).user.repositories;
  }
  return assertValid({
    username: user.login,
    to,
    days,
    total: c.contributionCalendar.totalContributions,
    commits: c.totalCommitContributions,
    prs: c.totalPullRequestContributions,
    issues: c.totalIssueContributions,
    stars,
    repos,
    followers: user.followers.totalCount,
    languages: [...bytes].map(([name, size]) => ({ name, size })).sort((a, b) => b.size - a.size),
  });
}

async function main() {
  if (!process.env.GITHUB_TOKEN?.trim()) {
    console.log('No GITHUB_TOKEN. Skipping fetch. Render uses saved data or labelled sample data.');
    return;
  }
  const data = await collect(config.username);
  await mkdir(new URL('.', cache), { recursive: true });
  const temp = new URL('github.json.tmp', cache);
  await writeFile(temp, JSON.stringify(data, null, 2) + '\n');
  await rename(temp, cache);
  console.log(`Saved public GitHub data for @${data.username} through ${data.to}.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  });
}
