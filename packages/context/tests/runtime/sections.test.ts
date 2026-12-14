import type { RuntimeResponse } from '../../src/runtime/protocol.js'
import type { JsonObject, JsonValue } from '../../src/runtime/stable-json.js'
import { Buffer } from 'node:buffer'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { estimateTokens } from '../../src/runtime/protocol.js'
import { fingerprintTree } from '../../src/runtime/repository.js'
import { stableJson } from '../../src/runtime/stable-json.js'
import { call, CLIENT_DOMAIN, createRepository, documentSource, removeRepository, SERVICE_DOMAIN, SERVICE_GUIDE } from './fixture.js'

// 测试只在临时工作树内写入固定夹具。
const roots: string[] = []
afterEach(async () => Promise.all(roots.splice(0).map(removeRepository)))
// 各片段及其拼接顺序独立标注，不从实现派生预期位置。
const prefix = '\uFEFF前言 😃  \r\n\r\n'
// 多别名父节和编码片段。
const parent = '<a id="规则"></a>\r\n<a name=\'also\'></a>\r\n\r\n# 顶层\r\n[例外](#%E4%BE%8B)\r\n'
// 含不同长度围栏、行内代码的跳级子节。
const child = '#### 同名\r\n`[假](#x)`\r\n````js\r\n```\r\n# 假\r\n[假](#x)\r\n````\r\n~~~~\r\n~~~\r\n## 假\r\n~~~~~\r\n'
// 同名空标题。
const empty = '#### 同名\r\n'
// 别名之外的块及列表入口。
const last = '<a id="例"></a>\r\n## 末节\r\n[返回](#规则)\r\n<a name="list"></a>\r\n- 选项\r\n\r\n<a id="para"></a>\r\n段落\r\n\r\n'
// 末尾没有换行的 Setext 标题。
const sibling = '结尾\r\n====\r\n尾部  '
// 期望按原顺序拼接的直属内容。
const pieces = [prefix, parent, child, empty, last, sibling]
// 所选文档身份。
const query = { documentId: SERVICE_GUIDE.id }

/** 直接写测试输入，保留 BOM、CRLF 与尾部空格。 */
async function ready(body = pieces.join('')): Promise<string> {
  // 强前置与可选关系分开声明。
  const guide = { ...SERVICE_GUIDE, relations: { requires: ['service'], related: ['client'] } }
  // 临时消费仓库。
  const root = await createRepository({ documents: [SERVICE_DOMAIN, { ...CLIENT_DOMAIN, body: '<a id="goal"></a>\n# Goal\n[cycle](../service/manual/retry.md#规则)' }, guide] })
  roots.push(root)
  await fs.writeFile(path.join(root, 'context', guide.relativePath), `\uFEFF${documentSource(guide).split('# Retry')[0]}${body}`)
  expect((await call(root, 'repository.inspect', {})).data?.context).toMatchObject({ state: 'ready' })
  return root
}

/** 从已经通过公开 Schema 的分页响应中获取行。 */
function rows(response: RuntimeResponse): JsonObject[] {
  expect(response.status, JSON.stringify(response.diagnostics)).not.toBe('failed')
  return response.data!.items as JsonObject[]
}

describe('section projections', () => {
  it('round trips independently labelled raw UTF-8 ranges while frontier stays normalized', async () => {
    // 保留字节细节的文档样例。
    const root = await ready()
    // 读取前的完整 Context 指纹。
    const original = await fingerprintTree(root, 'context')
    // 只含导航信息的目录。
    const outline = await call(root, 'document.outline', query)
    expect(outline.data).toMatchObject({ requires: ['service'], related: ['client'] })
    expect(JSON.stringify(outline.data)).not.toMatch(/src\/retry|段落|选项/)
    // 标题顺序与位置。
    const entries = rows(outline)
    expect(entries.map(item => [item.title, item.level, item.parentId])).toEqual([
      ['', 0, undefined],
      ['顶层', 1, undefined],
      ['同名', 4, 'h1-1'],
      ['同名', 4, 'h1-1'],
      ['末节', 2, 'h1-1'],
      ['结尾', 1, undefined],
    ])
    expect(entries[1]?.anchors).toEqual(['规则', 'also'])
    expect(entries[4]?.blockAnchors).toMatchObject([{ name: 'list', target: 'list' }, { name: 'para', target: 'block' }])
    // 临时定位必须附带的身份。
    const snapshotFingerprint = outline.data!.snapshotFingerprint
    // 逆序选取以验证稳定排序。
    const selection = { ...query, snapshotFingerprint, sectionIds: entries.map(entry => entry.sectionId).reverse() }
    // 全部直属切片。
    const direct = rows(await call(root, 'section.read', { ...selection, mode: 'direct' }))
    expect(direct.map(item => item.text)).toEqual(pieces)
    // 累计的 UTF-8 字节位置。
    let startByte = 0
    for (const [i, text] of pieces.entries()) {
      // 独立计算的预期右端点。
      const endByte = startByte + Buffer.byteLength(text)
      expect(entries[i]).toMatchObject({ startByte, directEndByte: endByte })
      expect(direct[i]).toMatchObject({ startByte, endByte })
      startByte = endByte
    }
    expect(startByte).toBe(outline.data!.bodyBytes)
    expect(rows(await call(root, 'section.read', { ...selection, anchors: ['also'] })).map(row => row.text)).toEqual([prefix, parent + child + empty + last, sibling])
    expect(rows(await call(root, 'section.read', { ...query, anchors: ['规则', 'also'], mode: 'direct' }))).toMatchObject([{
      matchedBy: 'alias',
      includesChildren: false,
      omittedChildren: ['h4-2', 'h4-3', 'h2-4'],
      fragmentLinks: ['#%E4%BE%8B'],
    }])
    expect(rows(await call(root, 'section.read', { ...query, anchors: ['例'] }))[0]).toMatchObject({ titlePath: ['顶层', '末节'], text: last })
    // 旧接口仍返回规范化正文。
    const old = rows(await call(root, 'frontier.query', { selectors: { documentIds: [query.documentId] }, depth: 3 }))
    expect(old[0]?.body).toMatchObject({ startByte: 0, text: `${pieces.join('').replace(/^\uFEFF/, '').replace(/\r/g, '').replace(/ +$/gm, '')}\n` })
    expect(await fingerprintTree(root, 'context')).toBe(original)
    expect(await fs.readdir(root)).not.toContain('.scratch')
  })

  it('classifies references without loading adjacent bodies, code or remote targets', async () => {
    // 带链接的初始样例。
    const root = await ready()
    // 父节子树内的真实出站目标。
    const refs = rows(await call(root, 'section.references', { ...query, anchors: ['规则'] }))
    expect(refs).toMatchObject([{ kind: 'fragment', fragment: '例', targetSectionId: 'h2-4' }, { kind: 'fragment', fragment: '规则' }])
    // 涵盖不同分类和拒绝路径的地址。
    const links = ['#规则', '../../client/domain.md#goal', '../../client/domain.md', 'https://example.test/x', '#%GG', '../../../../outside', '../../../alias', '#missing', '../../../src/retry.ts', 'javascript:foo', '#plain-title', '#重复']
    // 循环链接与引用式链接共用同一目标仓库。
    const withLinks = await ready(`<a id="规则"></a>\n# Plain title\n${links.map(href => `[x](${href})`).join(' ')} [ref][label]\n\n[label]: #规则\n\n## 重复\n## 重复\n`)
    await fs.symlink('src/retry.ts', path.join(withLinks, 'alias'))
    // 解析结果仅含链接事实。
    const results = rows(await call(withLinks, 'section.references', { ...query, anchors: ['规则'] }))
    expect(results.map(row => row.reason ?? row.kind)).toEqual([
      'fragment',
      'document-fragment',
      'document',
      'external',
      'INVALID_ENCODING',
      'PATH_SEGMENT_INVALID',
      'PATH_SYMLINK',
      'FRAGMENT_MISSING',
      'file',
      'UNSAFE_SCHEME',
      'fragment',
      'ANCHOR_AMBIGUOUS',
      'fragment',
    ])
    expect(results[1]).toMatchObject({ targetDocumentId: 'client', targetSectionId: 'h1-1' })
    expect(results[10]?.targetType).toBe('title')
    expect(JSON.stringify(results)).not.toContain('cycle')
    // 没有链接时应为空成功。
    const none = await call(withLinks, 'section.references', { documentId: 'service', sectionIds: ['h1-1'], snapshotFingerprint: (await call(withLinks, 'document.outline', { documentId: 'service' })).data?.snapshotFingerprint })
    expect(none).toMatchObject({ status: 'success', data: { total: 0, items: [] } })
  })

  it('rejects ambiguous, detached, invalid and missing addresses explicitly', async () => {
    // 包含独立块入口的样例。
    const root = await ready()
    for (const [input, code] of [
      [{ ...query, anchors: ['list'] }, 'ANCHOR_NOT_HEADING'],
      [{ ...query, anchors: ['para'] }, 'ANCHOR_NOT_HEADING'],
      [{ ...query, anchors: ['例', 'absent'] }, 'ANCHOR_NOT_FOUND'],
      [{ documentId: 'none', anchors: ['a'] }, 'DOCUMENT_NOT_FOUND'],
      [{ ...query, sectionIds: ['h1-1'] }, 'SNAPSHOT_REQUIRED'],
      [{ ...query, anchors: [] }, 'REQUEST_FIELD_INVALID'],
      [{ ...query, anchors: ['a', 'a'] }, 'REQUEST_FIELD_INVALID'],
      [{ ...query, anchors: ['例'], mode: 'all' }, 'REQUEST_FIELD_INVALID'],
      [{ ...query, path: '..' }, 'REQUEST_FIELD_UNKNOWN'],
      [{ documentId: '../../file' }, 'REQUEST_FIELD_INVALID'],
    ]) {
      expect((await call(root, 'section.read', input)).diagnostics?.[0]?.code).toBe(code)
    }
    // 同名显式锚点不可任选。
    const duplicate = await ready('<a id="x"></a>\n# 一\n<a name="x"></a>\n# 二')
    expect(rows(await call(duplicate, 'document.outline', query)).map(row => row.ambiguousAnchors)).toEqual([['x'], ['x']])
    expect((await call(duplicate, 'section.read', { ...query, anchors: ['x'] })).diagnostics?.[0]?.code).toBe('ANCHOR_AMBIGUOUS')
  })

  it('counts the envelope, never cuts a section and binds cursors to every projection', async () => {
    // 独立分页样例。
    const root = await ready()
    // 首项加封套可以容纳的预算。
    const budget = { items: 1, estimatedTokens: 1500, bytes: 4500 }
    // 首个目录页。
    const outline = await call(root, 'document.outline', query, { budget })
    // 用于验证跨调用失效的章节快照。
    const snapshotFingerprint = outline.data!.snapshotFingerprint
    for (const [name, input, count] of [
      ['document.outline', query, 6],
      ['section.read', { ...query, anchors: ['例', '规则'], mode: 'direct' }, 2],
      ['section.references', { ...query, anchors: ['规则'] }, 2],
    ] as const) {
      // 逐页检验响应完整性。
      let page = await call(root, name, input, { budget })
      for (let i = 0; i < count; i++) {
        expect(rows(page)).toHaveLength(1)
        expect(page.data?.offset).toBe(i)
        expect(Buffer.byteLength(stableJson(page as unknown as JsonValue))).toBeLessThanOrEqual(budget.bytes)
        expect(estimateTokens(page as unknown as JsonValue)).toBeLessThanOrEqual(budget.estimatedTokens)
        if (i + 1 === count)
          break
        expect(page.status).toBe('incomplete')
        page = await call(root, name, input, { cursor: page.cursor!, budget })
      }
      expect(page.status).toBe('success')
      expect(page.cursor).toBeUndefined()
      // 不足以容纳首条的请求。
      const tiny = await call(root, name, input, { budget: { bytes: 500 } })
      expect(tiny).toMatchObject({ status: 'failed', diagnostics: [{ code: 'BUDGET_TOO_SMALL', message: expect.stringMatching(/bytes and \d+ estimated tokens/) }] })
      expect(tiny.cursor).toBeUndefined()
    }
    // 验证能力和预算均不可替换。
    const cursor = outline.cursor!
    expect((await call(root, 'section.read', { ...query, anchors: ['例'] }, { budget, cursor })).diagnostics?.[0]?.code).toBe('CURSOR_STALE')
    expect((await call(root, 'document.outline', query, { budget: { items: 2 }, cursor })).diagnostics?.[0]?.code).toBe('CURSOR_STALE')
    expect((await call(root, 'document.outline', query, { budget, cursor: `${cursor}!` })).diagnostics?.[0]?.code).toBe('CURSOR_INVALID')
    await fs.appendFile(path.join(root, 'context', SERVICE_GUIDE.relativePath), '\n')
    expect((await call(root, 'document.outline', query, { budget, cursor })).diagnostics?.[0]?.code).toBe('CURSOR_STALE')
    for (const capability of ['section.read', 'section.references'])
      expect((await call(root, capability, { ...query, snapshotFingerprint, sectionIds: ['h1-1'] })).diagnostics?.[0]?.code).toBe('SNAPSHOT_STALE')
  })

  it('gives a usable direct fallback for oversized subtrees', async () => {
    // 超过输出硬上限的完整子树。
    const root = await ready(`<a id="all"></a>\n# All\n## Child\n${'中'.repeat(130000)}`)
    // 允许切换为直属模式的父节选择。
    const input = { ...query, anchors: ['all'] }
    expect((await call(root, 'section.read', input)).diagnostics?.[0]).toMatchObject({ code: 'RESULT_ITEM_TOO_LARGE', message: expect.stringContaining('direct') })
    expect(rows(await call(root, 'section.read', { ...input, mode: 'direct' }))[0]?.omittedChildren).toEqual(['h2-2'])
  })
})
