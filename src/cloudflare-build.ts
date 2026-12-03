/** Cloudflare Pages runs this command from the CAD repository on master. */
for (const command of [
  ['bun', 'install', '--frozen-lockfile', '--ignore-scripts'],
  ['bunx', '--no-install', 'playwright', 'install', 'chromium'],
  ['bun', 'test', './src'],
  ['bun', 'run', 'publish'],
]) {
  const process = Bun.spawn(command, { stdout: 'inherit', stderr: 'inherit' })
  const status = await process.exited
  if (status !== 0) throw Error(`${command.join(' ')} failed (${status})`)
}
