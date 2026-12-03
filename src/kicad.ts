/** Export revisioned PCBs and schematics through the native KiCad exporter. */
const root = new URL('../', import.meta.url).pathname
const run = Bun.spawn(['uv', 'run', '--project', root + 'src', '--frozen', '--no-build', 'python', root + 'src/kicad.py', ...Bun.argv.slice(2)], {
  env: { ...process.env, UV_PROJECT_ENVIRONMENT: root + 'build/python' }, stdout: 'inherit', stderr: 'inherit',
})
process.exitCode = await run.exited
