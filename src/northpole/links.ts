import { REPO_URL, SETTINGS } from '../settings.ts';

export { REPO_URL };

/**
 * The one issue form for a booth: it builds your booth if you don't have one
 * yet, and changes it if you do.
 */
export const BOOTH_REQUEST_URL = `${REPO_URL}/issues/new?template=01-your-booth.yml`;

/**
 * The one issue form for a level: it builds your level if you don't have one
 * yet, and changes it if you do.
 */
export const LEVEL_REQUEST_URL = `${REPO_URL}/issues/new?template=02-your-level.yml`;

/**
 * The feedback form: what a visitor thinks of the site or the factory, kept
 * open and welcomed (docs/specs/booth-requests.md).
 */
export const FEEDBACK_URL = `${REPO_URL}/issues/new?template=05-feedback.yml`;

/**
 * The form for telling the maintainers something is wrong with a booth: a
 * public issue they read (docs/adr/0085-report-a-booth.md).
 */
export const REPORT_BOOTH_URL = `${REPO_URL}/issues/new?template=07-report-a-booth.yml`;

/** The report form with `login`'s booth filled in, and its title begun. */
export function reportBoothUrl(login: string): string {
  const booth = encodeURIComponent(`@${login}`);
  return `${REPORT_BOOTH_URL}&booth=${booth}&title=${encodeURIComponent('Report: ')}${booth}`;
}

/** Where "claim a booth" links go: the same form, for someone without a booth.
 * @alias the same form under the name its links use
 */
export const CLAIM_URL = BOOTH_REQUEST_URL;

/** Where "Build your own" links go: the same form, empty.
 * @alias the same form under the name its links use
 */
export const BUILD_YOUR_OWN_URL = BOOTH_REQUEST_URL;

/** A GitHub login's profile, or nothing for text that isn't a login. */
export function profileUrl(login: string): string | undefined {
  return /^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$/i.test(login)
    ? `${SETTINGS.github.web}/${login}`
    : undefined;
}

/** Where "ask for a change" links go: the same form, for someone with a booth.
 * @alias the same form under the name its links use
 */
export const CHANGE_URL = BOOTH_REQUEST_URL;

/**
 * The opt-in "keep me posted" form: a private form, run outside this site,
 * that asks for a GitHub handle and an email with explicit consent. The site
 * only links to it. Empty until a maintainer fills it in, and until then the
 * link goes to a page here that says the list opens soon and collects nothing.
 */
export const KEEP_POSTED_URL: string = '';

/** Where "Keep me posted" links go: the real form once it's set, or the placeholder page. */
export const keepPostedHref = (url: string = KEEP_POSTED_URL) => url || '#/keep-posted';

/** How a booth request becomes a booth on the map, for visitors who wonder. */
export const HOW_IT_WORKS_URL = `${REPO_URL}/blob/main/docs/how-it-works.md`;

/** "Run this on your own repo": how to set up a Tessl factory on a repository of your own. */
export const OWN_REPO_URL = `${REPO_URL}/blob/main/RUN-YOUR-OWN.md`;

/**
 * The free credits offer for people who sign up for Tessl: where it goes, and
 * its one short line beside the "own repo" link. The site shows the offer only
 * once both are set; the issue's "Your booth is on the map" comment needs only
 * the link (`signupNote`).
 */
const TESSL_SIGNUP_URL: string = SETTINGS.tessl.signup;
const TESSL_SIGNUP_OFFER = '';

/** A page's address without its query or a closing slash, so one place is one place however it's written. */
const placeOf = (url: URL) => `${url.origin}${url.pathname.replace(/\/$/, '')}`;

/**
 * What a place we link to is called in its tag, `utm_content`, as Tessl's
 * reports read it, or undefined for a place the settings don't name. A
 * setting left empty names no place, and never stops the others' links.
 */
export function contentOf(
  url: URL,
  tessl: Partial<Record<string, string>> = SETTINGS.tessl,
): string | undefined {
  const names: [string, string][] = [
    [tessl.signup ?? '', 'product_signup'],
    [SETTINGS.aiDevcon.tickets, 'event_registration'],
    [tessl.academy ?? '', 'academy'],
    [tessl.podcast ?? '', 'podcast'],
    [tessl.blog ?? '', 'blog'],
    [tessl.youtube ?? '', 'youtube'],
    [tessl.home ?? '', 'home'],
  ];
  return names.find(
    ([place]) => URL.canParse(place) && placeOf(new URL(place)) === placeOf(url),
  )?.[1];
}

/**
 * A link out, tagged with where the visit came from, so Tessl and the events
 * we link to can tell this carnival sent it: this site, a referral, this
 * edition, and which of our links it was (`utm_content`), when it is one of
 * the places in the settings.
 */
export function withUtm(url: string): string {
  const tagged = new URL(url);
  tagged.searchParams.set('utm_source', SETTINGS.utm.source);
  tagged.searchParams.set('utm_medium', SETTINGS.utm.medium);
  tagged.searchParams.set('utm_campaign', SETTINGS.utm.campaign);
  const content = contentOf(tagged);
  if (content) tagged.searchParams.set('utm_content', content);
  return tagged.toString();
}

/**
 * The quiet last line of the comment that closes a booth request when its
 * booth merged on its own: free Tessl credits for a factory of your own.
 * Nothing while there's no https signup link.
 */
export function signupNote(url: string = TESSL_SIGNUP_URL): string {
  if (!/^https:\/\//i.test(url)) return '';
  const href = withUtm(url);
  return `\n\n_Built with Tessl. Want a factory like this on your own repository? [Tessl gives you free credits to start](${href})._`;
}

/** The offer to show, or nothing while either half is missing or the link isn't https. */
export function signupOffer(
  url: string = TESSL_SIGNUP_URL,
  text: string = TESSL_SIGNUP_OFFER,
): { url: string; text: string } | undefined {
  return /^https:\/\//i.test(url) && text.trim() ? { url, text: text.trim() } : undefined;
}
