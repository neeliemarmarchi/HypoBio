// Package the Vite client and the same coach handler into a self-contained Sites Worker.
import { build } from 'esbuild'
import { readdir, readFile, mkdir, copyFile, stat } from 'node:fs/promises'
import { extname, join, relative } from 'node:path'
import { gzipSync } from 'node:zlib'
const root = 'dist/client'
const contentTypes: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
}
const files: Record<string, { type: string; data: string; gz: boolean }> = {}
async function collect(dir: string) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      await collect(path)
      continue
    }
    const ext = extname(path),
      raw = await readFile(path),
      gz = ['.js', '.html', '.css', '.svg'].includes(ext)
    files['/' + relative(root, path)] = {
      type: contentTypes[ext] || 'application/octet-stream',
      gz,
      data: (gz ? gzipSync(raw) : raw).toString('base64'),
    }
  }
}
await collect(root)
await mkdir('dist/server', { recursive: true })
await build({
  stdin: {
    contents: `
  import { handleCoach } from './server/coach'
  const assets=${JSON.stringify(files)}
  export default { async fetch(request,env){
    const path=new URL(request.url).pathname
    if(path==='/api/coach') return handleCoach(request,env)
    if(request.method!=='GET' && request.method!=='HEAD') return new Response(null,{status:405})
    const file=assets[path==='/'?'/index.html':path]
    if(!file)return new Response('Not found',{status:404})
    const headers={'content-type':file.type,'cache-control':path.startsWith('/assets/')?'public, max-age=31536000, immutable':'no-cache'}
    if(request.method==='HEAD')return new Response(null,{headers})
    const bytes=Uint8Array.from(atob(file.data),c=>c.charCodeAt(0))
    const body=file.gz?new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')):bytes
    return new Response(body,{headers})
  }}
`,
    resolveDir: process.cwd(),
    loader: 'ts',
  },
  bundle: true,
  format: 'esm',
  platform: 'browser',
  outfile: 'dist/server/index.js',
})
// A public checkout does not include the private Sites configuration.
if (await stat('.openai/hosting.json').catch((error) => {
  if (error.code !== 'ENOENT') throw error
  return null
})) {
  await mkdir('dist/.openai', { recursive: true })
  await copyFile('.openai/hosting.json', 'dist/.openai/hosting.json')
}
