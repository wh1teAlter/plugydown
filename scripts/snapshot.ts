import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { promises as fs } from 'node:fs'
import path from 'node:path'

/** 以交付根为基准，按稳定路径顺序记录普通文件的权限和字节摘要。 */
export type DirectorySnapshot = Record<string, {
  /** 文件的 POSIX 权限位，仅保留低九位。 */
  mode: number
  /** 文件原始字节的 SHA-256 指纹。 */
  sha256: string
}>

/**
 * 只读生成交付目录的文件内容与权限快照，拒绝链接和特殊文件。
 *
 * @param root - 待生成快照的交付目录根路径。
 * @returns 以交付相对路径为键的权限位和内容哈希映射。
 * @throws 发现符号链接或特殊文件触发断言失败；读取错误继续抛出。
 * @remarks 调用阶段：aaplugin build 完成后的交付验收；只读访问已构建产物。
 */
export async function snapshot(root: string): Promise<DirectorySnapshot> {
  assert((await fs.lstat(root)).isDirectory(), 'Snapshot root must be a regular directory')
  // 文件名可能与对象原型属性同名，所有条目都作为普通键处理。
  const entries: DirectorySnapshot = Object.create(null)
  /** 递归收集交付目录中的文件，按稳定相对路径保存快照。 */
  async function walk(directory: string): Promise<void> {
    for (const name of (await fs.readdir(path.join(root, directory))).sort()) {
      // 当前文件相对所属根目录的稳定路径。
      const relative = path.posix.join(directory, name)
      // 当前受检文件的实际路径，仅用于内部读写操作。
      const file = path.join(root, relative)
      // 通过 lstat 取得的文件类型、权限和大小，避免隐式跟随链接。
      const info = await fs.lstat(file)
      assert(!info.isSymbolicLink(), `Unexpected symlink: ${relative}`)
      if (info.isDirectory()) {
        await walk(relative)
      }
      else {
        assert(info.isFile(), `Unexpected special file: ${relative}`)
        entries[relative] = { mode: info.mode & 0o777, sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex') }
      }
    }
  }
  await walk('')
  return entries
}
