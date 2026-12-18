import fs from "node:fs/promises";

const username = "chotimau";

// Fetch profile information
const profileResponse = await fetch(
  `https://api.github.com/users/${username}`
);

if (!profileResponse.ok) {
  throw new Error(`Profile API error: ${profileResponse.status}`);
}

const profile = await profileResponse.json();

// Fetch repository information
const reposResponse = await fetch(
  `https://api.github.com/users/${username}/repos?sort=updated&per_page=100`
);

if (!reposResponse.ok) {
  throw new Error(`Repositories API error: ${reposResponse.status}`);
}

const repositories = await reposResponse.json();

// Combine our data
// Calculate statistics
const totalStars = repositories.reduce(
  (total, repo) => total + repo.stargazers_count,
  0
);

const totalForks = repositories.reduce(
  (total, repo) => total + repo.forks_count,
  0
);

// Count languages
const languages = {};

repositories.forEach(repo => {
  if (repo.language) {
    languages[repo.language] = (languages[repo.language] || 0) + 1;
  }
});
// Fetch contribution data using GitHub GraphQL API

const graphqlQuery = {
  query: `
    query($username: String!) {
      user(login: $username) {
        contributionsCollection {
          totalCommitContributions
          totalIssueContributions
          totalPullRequestContributions
          totalRepositoryContributions

          contributionCalendar {
            totalContributions

            weeks {
              contributionDays {
                date
                contributionCount
              }
            }
          }
        }
      }
    }
  `,

  variables: {
    username
  }
};

const graphqlResponse = await fetch(
  "https://api.github.com/graphql",
  {
    method: "POST",

    headers: {
      "Authorization": `Bearer ${process.env.GITHUB_TOKEN}`,
      "Content-Type": "application/json"
    },

    body: JSON.stringify(graphqlQuery)
  }
);

if (!graphqlResponse.ok) {
  throw new Error(`GraphQL API error: ${graphqlResponse.status}`);
}

const graphqlData = await graphqlResponse.json();

if (graphqlData.errors) {
  throw new Error(JSON.stringify(graphqlData.errors, null, 2));
}

const contributions =
  graphqlData.data.user.contributionsCollection;
  
// Combine all data
const githubData = {
  profile: {
    username: profile.login,
    name: profile.name,
    avatar: profile.avatar_url,
    public_repos: profile.public_repos,
    followers: profile.followers,
    following: profile.following
  },

  statistics: {
    total_stars: totalStars,
    total_forks: totalForks,
    total_repositories: repositories.length
  },

  languages,

  repositories: repositories.map(repo => ({
    name: repo.name,
    description: repo.description,
    language: repo.language,
    stars: repo.stargazers_count,
    forks: repo.forks_count,
    url: repo.html_url
  }
)),
 contributions: {
  total: contributions.contributionCalendar.totalContributions,

  commits: contributions.totalCommitContributions,

  issues: contributions.totalIssueContributions,

  pull_requests: contributions.totalPullRequestContributions,

  repositories: contributions.totalRepositoryContributions,

  calendar: contributions.contributionCalendar.weeks
}
};
// Create directory
await fs.mkdir("profile/data", { recursive: true });

// Save data
await fs.writeFile(
  "profile/data/github.json",
  JSON.stringify(githubData, null, 2)
);

console.log("GitHub data successfully retrieved!");
console.log("Username:", profile.login);
console.log("Repositories:", repositories.length);
console.log(
  "Total stars:",
  repositories.reduce((total, repo) => total + repo.stargazers_count, 0)
);
