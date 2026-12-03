import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const directory = dirname(fileURLToPath(import.meta.url))
const env = { ...process.env }
if (process.platform === 'win32') {
  const studioJava = join(env.ProgramFiles || 'C:/Program Files', 'Android/Android Studio/jbr')
  const userSdk = join(env.LOCALAPPDATA || '', 'Android/Sdk')
  const jdks = join(env.USERPROFILE || '', '.jdks')
  const candidates = [env.JAVA_HOME, studioJava,
    resolve(directory, '../../BedtimePlayer/.tools/jdk/jdk-21.0.12.1+1'),
    ...(existsSync(jdks) ? readdirSync(jdks).map(name => join(jdks, name)) : [])]
  const java = candidates.find(path => path && existsSync(join(path, 'release')) &&
    /JAVA_VERSION="(17|21)\./.test(readFileSync(join(path, 'release'), 'utf8')))
  if (!java) throw new Error('Set JAVA_HOME to JDK 17 or 21. Gradle 8.13 cannot use Studio JDK 25.')
  env.JAVA_HOME = java
  if (!env.ANDROID_HOME && existsSync(userSdk)) env.ANDROID_HOME = userSdk
}
if (!existsSync(resolve(directory, '../node_modules/vite'))) {
  throw new Error('Install the game dependencies first: npm ci (from the CRD project root).')
}
const task = process.argv[2] || 'assembleDebug'
if (!['assembleDebug', 'assembleRelease', 'bundleRelease', 'lintDebug'].includes(task)) {
  throw new Error(`Unsupported Android build task: ${task}`)
}
const result = process.platform === 'win32'
  ? spawnSync('cmd.exe', ['/d', '/c', `gradlew.bat :app:${task} --console=plain`], { cwd: directory, env, stdio: 'inherit' })
  : spawnSync('sh', ['./gradlew', `:app:${task}`, '--console=plain'], { cwd: directory, env, stdio: 'inherit' })
if (result.error) throw result.error
process.exit(result.status ?? 1)
