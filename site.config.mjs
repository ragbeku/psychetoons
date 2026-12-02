/**
 * GitHub Pages defaults are inferred during GitHub Actions builds.
 * For a custom domain, set PUBLIC_SITE_URL and PUBLIC_BASE_PATH in GitHub
 * repository variables (for example https://psychetoons.com and /).
 */
const [ownerFromRepo, repoFromRepo] = (process.env.GITHUB_REPOSITORY || '').split('/');
const owner = process.env.GITHUB_REPOSITORY_OWNER || ownerFromRepo || '';
const repo = repoFromRepo || '';
const isUserOrOrgSite = owner && repo === `${owner}.github.io`;
const isGitHubBuild = Boolean(owner && repo);

export const siteUrl = (process.env.PUBLIC_SITE_URL || '').trim()
  || (isGitHubBuild ? `https://${owner}.github.io` : 'https://psychetoons.com');

const requestedBase = (process.env.PUBLIC_BASE_PATH || '').trim();
const inferredBase = isGitHubBuild && !isUserOrOrgSite ? `/${repo}` : '/';
export const basePath = (requestedBase || inferredBase).startsWith('/')
  ? (requestedBase || inferredBase)
  : `/${requestedBase || inferredBase}`;

export const normalizedBase = basePath.endsWith('/') ? basePath : `${basePath}/`;
