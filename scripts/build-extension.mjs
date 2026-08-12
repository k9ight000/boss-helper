import { build } from 'wxt'

const browser = process.argv[2]
if (!browser) {
  console.error('Usage: node scripts/build-extension.mjs <browser> [--mv3]')
  process.exit(2)
}

function flush(stream) {
  return new Promise((resolve) => stream.write('', resolve))
}

try {
  await build({
    browser,
    manifestVersion: process.argv.includes('--mv3') ? 3 : undefined,
  })
  await Promise.all([flush(process.stdout), flush(process.stderr)])
  process.exit(0)
} catch (error) {
  console.error(error)
  await Promise.all([flush(process.stdout), flush(process.stderr)])
  process.exit(1)
}
