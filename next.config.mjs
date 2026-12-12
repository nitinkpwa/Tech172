/** Dev serves /api/companion. `npm run build` sets STATIC_EXPORT so Cloudflare still receives ./out. */
const staticExport = process.env.STATIC_EXPORT === '1';
export default { ...(staticExport ? { output: 'export' } : {}), images: { unoptimized: true }, trailingSlash: true };
