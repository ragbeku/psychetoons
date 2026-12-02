/** Prefix root-relative Markdown links and images for GitHub Pages project sites. */
export default function remarkBasePath(options = {}) {
  const base = String(options.base || '/');
  if (base === '/') return () => {};

  return (tree) => {
    const visit = (node) => {
      if (!node || typeof node !== 'object') return;
      if ((node.type === 'link' || node.type === 'image' || node.type === 'definition')
        && typeof node.url === 'string'
        && node.url.startsWith('/')
        && !node.url.startsWith('//')) {
        node.url = `${base.replace(/\/$/, '')}${node.url}`;
      }
      if (Array.isArray(node.children)) node.children.forEach(visit);
    };
    visit(tree);
  };
}
