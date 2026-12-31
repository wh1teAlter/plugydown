import { appendFileSync, existsSync, readFileSync, renameSync } from 'node:fs'
import process from 'node:process'

// 限定在测试准备的产品目录，防止从仓库或产品根误启动。
if (!existsSync('second.json') || !existsSync('first.json'))
  throw new Error('Missing test fixture')

// 仅在临时工作区交替提供两套预制样本，记录真实 pnpm 调用顺序。
if (process.argv[2] === 'build') {
  if (existsSync('first')) {
    renameSync('first', 'dist')
  }
  else {
    renameSync('dist', 'previous')
    renameSync('second', 'dist')
  }
  appendFileSync('calls', 'B')
}
else {
  appendFileSync('calls', 'I')
  process.stdout.write(readFileSync(existsSync('second') ? 'first.json' : 'second.json'))
}
