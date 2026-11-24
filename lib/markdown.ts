import MarkdownIt from 'markdown-it';

/**
 * Markdown for staff-written content. Raw HTML is disabled (html: false), so tags are shown as
 * text; links are limited to http(s), mailto and tel, and open safely. No staff member can
 * inject HTML or JavaScript through the CMS.
 */
const md = new MarkdownIt({ html: false, linkify: true, typographer: true, breaks: false });

const SAFE = /^(https?:|mailto:|tel:|\/(?!\/)|#)/i;
md.validateLink = (url: string) => SAFE.test(url.trim());

const defaultLinkOpen = md.renderer.rules.link_open ?? ((t, i, o, _e, s) => s.renderToken(t, i, o));
md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
  const href = tokens[idx]?.attrGet('href') ?? '';
  if (/^https?:/i.test(href)) {
    tokens[idx]?.attrSet('rel', 'noopener noreferrer nofollow');
    tokens[idx]?.attrSet('target', '_blank');
  }
  return defaultLinkOpen(tokens, idx, options, env, self);
};
// Images are not allowed in notes (photographs go through the media library).
md.disable(['image']);

export const renderMarkdown = (src: string) => md.render(src);
