/**
 * Idempotently make a repository's GitHub Pages build with GitHub Actions
 * (`build_type=workflow`), which is what `actions/deploy-pages` needs.
 *
 * The three write paths are deliberate:
 *   - GET 200 + `build_type=workflow` -> nothing to do (`exists`);
 *   - GET 200 + anything else         -> PUT `build_type=workflow` (`fixed`).
 *     A repository's first push often creates a legacy Pages site, so a blind
 *     POST returns 403/409 and the legacy builder keeps failing with a 404 site;
 *   - GET 404                        -> POST `build_type=workflow` (`created`).
 *
 * Any other outcome is an explicit error: callers must never mark a repository
 * as configured when Pages is absent or still legacy. The token is only sent in
 * the Authorization header and is never included in logs or error messages.
 */

const API = 'https://api.github.com';
const REPO_PATTERN = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

/** A short, token-free description of a failed GitHub response. */
function describe(response) {
  const data = response.data;
  const message = data && typeof data.message === 'string' ? data.message : '';
  const status = `HTTP ${response.status}`;
  return message ? `${status} (${message.slice(0, 200)})` : status;
}

/**
 * Ensure Pages exists and uses the workflow build type.
 *
 * @param {object} options
 * @param {string} options.repo          `owner/name`
 * @param {string} options.token         GitHub token with Pages write access
 * @param {Function} [options.fetchImpl] fetch-compatible implementation (tests)
 * @param {Function} [options.log]       progress sink; never receives the token
 * @returns {Promise<'exists'|'fixed'|'created'>}
 */
export async function ensurePages({repo, token, fetchImpl = fetch, log = () => {}}) {
  if (typeof repo !== 'string' || !REPO_PATTERN.test(repo)) {
    throw new Error(`invalid repository ${JSON.stringify(repo)} (expected owner/name)`);
  }
  if (!token) throw new Error('no GitHub token (GH_TOKEN or GITHUB_TOKEN is required)');

  const request = async (method, route, body) => {
    const response = await fetchImpl(API + route, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        ...(body ? {'Content-Type': 'application/json'} : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await response.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }
    return {status: response.status, data};
  };

  const current = await request('GET', `/repos/${repo}/pages`);
  if (current.status === 200) {
    if (current.data && current.data.build_type === 'workflow') {
      log(`${repo}: Pages already uses build_type=workflow`);
      return 'exists';
    }
    const put = await request('PUT', `/repos/${repo}/pages`, {build_type: 'workflow'});
    if (put.status === 200 || put.status === 204) {
      log(`${repo}: Pages switched to build_type=workflow`);
      return 'fixed';
    }
    throw new Error(`${repo}: cannot switch Pages to build_type=workflow: ${describe(put)}`);
  }
  if (current.status === 404) {
    const post = await request('POST', `/repos/${repo}/pages`, {build_type: 'workflow'});
    if (post.status === 200 || post.status === 201 || post.status === 204) {
      log(`${repo}: Pages enabled with build_type=workflow`);
      return 'created';
    }
    throw new Error(`${repo}: cannot create Pages: ${describe(post)}`);
  }
  throw new Error(`${repo}: cannot read Pages: ${describe(current)}`);
}
