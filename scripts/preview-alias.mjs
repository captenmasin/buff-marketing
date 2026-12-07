const branch = process.argv[2];
let alias = branch
  .toLowerCase()
  .replace(/[^a-z0-9-]+/g, '-')
  .replace(/-+/g, '-')
  .replace(/^-+|-+$/g, '');

if (!/^[a-z]/.test(alias)) alias = `branch-${alias}`;

// Leave room for "-buff-marketing" within Cloudflare's 63-character DNS label.
console.log(alias.slice(0, 63 - '-buff-marketing'.length).replace(/-+$/g, ''));
