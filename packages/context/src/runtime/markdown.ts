import type { Nodes } from 'mdast'
import type { ContextDocument } from './document.js'
import type { KnowledgeGraph } from './graph.js'
import type { JsonObject } from './stable-json.js'
import { Buffer } from 'node:buffer'
import path from 'node:path'
import { fromMarkdown } from 'mdast-util-from-markdown'
import { toString as headingText } from 'mdast-util-to-string'
import { RuntimeFault } from './protocol.js'
import { assertSafeRelativePath, lstatRepositoryPath } from './repository.js'

/** 标题、直属范围与完整子树；所有区间均为原始正文 UTF-8 半开区间。 */
export interface Section {
  /** 当前原文快照内的临时地址。 */
  sectionId: string
  title: string
  /** 前言为零，标题为一至六。 */
  level: number
  parent?: Section
  anchors: string[]
  /** 未绑定标题的独立空锚点，保留真实位置。 */
  blocks: { name: string, startByte: number, target: string }[]
  /** 含显式锚点的首字节。 */
  startByte: number
  /** 标题所在行的起始字节。 */
  headingByte: number
  /** AST 标题结束位置，保留其后的原始换行参与比对。 */
  headingEndByte: number
  /** 直属内容右端点，不含子节。 */
  directEndByte: number
  /** 子树右端点。 */
  endByte: number
  children: Section[]
}

/** Markdown 链接的引用位置和未经 URI 解码的目标。 */
interface Link {
  startByte: number
  href: string
}

/** 单篇正文的重叠索引画像，仅提取长代码块与段落十词片段供跨文档重复检测。 */
export interface DocumentProfile {
  /** 去重后的长代码块归一化正文（至少 80 UTF-8 字节），用于跨篇精确比对。 */
  readonly codeBlocks: readonly string[]
  /** 去重后的正文十词片段，用于跨篇重复规则检出。 */
  readonly proseShingles: readonly string[]
}

/** 单次请求内的派生视图，不写入磁盘。 */
export interface Markdown {
  bytes: Buffer
  sections: Section[]
  /** 去掉标题、占位符等节点后，正文块在原始字节中的起点，仅写作检查需要。 */
  content: number[]
  /** 仅写作检查与增长分析填充的结构画像，用于非阻断噪声与重复检测。 */
  profile?: DocumentProfile
  links: Link[]
  /** 同名地址以 null 标记歧义，绝不任选首个。 */
  targets: Map<string, Section | 'block' | null>
  /** 普通标题片段仅作导航提示，不能充当显式锚点。 */
  titles: Map<string, Section | null>
}

/** 按源码顺序访问语法树，忽略无语法子节点的代码内容。 */
function* walk(node: Nodes): Generator<Nodes> {
  yield node
  if ('children' in node) {
    for (const child of node.children)
      yield* walk(child)
  }
}

/** 记录唯一地址，重复时保留歧义事实。 */
function register<T>(map: Map<string, T | null>, key: string, target: T): void {
  map.set(key, map.has(key) ? null : target)
}

// 参与跨文档精确代码块比对的最小归一化字节数，跳过极短命令片段。
const MIN_CODE_BLOCK_BYTES = 80
// 跨文档正文重复检出使用的连续词窗大小。
const PROSE_SHINGLE_SIZE = 10
// 按单字切分中日韩表意字符并保留完整 ASCII 标识与路径词元。
const PROSE_TOKEN = /[\u3040-\u30FF\u3400-\u9FFF\uF900-\uFAFF]|[a-z0-9]+(?:[./:_-][a-z0-9]+)*/g

/** 从已解析语法树提取长代码块与段落十词片段，不重新读取磁盘。 */
function extractProfile(tree: Nodes): DocumentProfile {
  // 去重后的长代码块集合。
  const codeBlocks = new Set<string>()
  // 去重后的正文十词片段集合。
  const proseShingles = new Set<string>()

  for (const node of walk(tree)) {
    if (node.type === 'code') {
      // 折叠空白后用于跨文档精确代码块匹配。
      const normalized = node.value.replace(/\s+/g, ' ').trim()
      if (Buffer.byteLength(normalized, 'utf8') >= MIN_CODE_BLOCK_BYTES)
        codeBlocks.add(normalized)
      continue
    }
    if (node.type !== 'paragraph')
      continue
    // 去掉链接地址、行内标记和 HTML 后的纯文本段落。
    const text = headingText(node, { includeHtml: false }).trim()
    if (!text)
      continue
    // 统一大小写与兼容形式后的词元序列，仅在单段落内滑窗避免跨节拼接。
    const tokens = text.normalize('NFKC').toLowerCase().match(PROSE_TOKEN)
    if (!tokens || tokens.length < PROSE_SHINGLE_SIZE)
      continue
    for (let index = 0; index <= tokens.length - PROSE_SHINGLE_SIZE; index++)
      proseShingles.add(tokens.slice(index, index + PROSE_SHINGLE_SIZE).join(' '))
  }

  return {
    codeBlocks: [...codeBlocks],
    proseShingles: [...proseShingles],
  }
}

/** 逐段判断说明文字，列表、引用和表格的占位内容不得拼成有效答案。 */
function hasProse(node: Nodes): boolean {
  if (node.type === 'list' || node.type === 'listItem' || node.type === 'blockquote')
    return node.children.some(hasProse)
  if (node.type !== 'paragraph')
    return false
  // CommonMark 将整张表解析为段落，单独跳过表头及分隔行。
  const lines = headingText(node, { includeHtml: false }).trim().split(/\r\n?|\n/)
  const divider = lines[1] ?? ''
  const table = lines[0]?.includes('|') && divider.includes('---') && /^[ \t|:-]+$/.test(divider)
  for (const line of table ? lines.slice(2) : lines) {
    for (const cell of line.split('|')) {
      const value = cell.trim()
      if (/[\p{L}\p{N}]/u.test(value) && !/^(?:todo|tbd|待补充|暂无)[.。…]*$/i.test(value))
        return true
    }
  }
  return false
}

/**
 * 从单篇原文派生标题、独占行空锚点与 CommonMark 链接。
 * @param raw - 未规范化的正文。
 * @param inspectContent - 是否为规范检查投影实质内容。
 * @returns 仅包含当前输入的字节视图。
 * @throws 解析器不能处理输入时报告 MARKDOWN_PARSE_FAILED。
 * @remarks 目录、读取、引用及升级盘点阶段按需调用。
 */
export function parseMarkdown(raw: string, inspectContent = false): Markdown {
  // 显式剥离一次 BOM，补回解析器未计入的字节。
  const source = raw.replace(/^\uFEFF/, '')
  // 正文 BOM 占用的 UTF-8 字节数。
  const bom = raw.length === source.length ? 0 : 3
  // 供原文切片使用的缓冲区。
  const bytes = Buffer.from(raw)
  // 仅在码点边界访问 AST 的 UTF-16 偏移。
  const offsets = new Uint32Array(source.length + 1)
  // 当前码点起始的 UTF-16 偏移。
  let offset = 0
  // 已消费的 UTF-8 字节数（含 BOM）。
  let size = bom
  for (const point of source) {
    offsets[offset] = size
    size += Buffer.byteLength(point)
    offset += point.length
  }
  offsets[offset] = size
  // 行首坐标允许标题和独立锚点带缩进。
  const lines = [0]
  for (const match of source.matchAll(/\r\n?|\n/g))
    lines.push(match.index + match[0].length)
  // CommonMark 语法树只在本次派生期间存活。
  let tree
  try {
    tree = fromMarkdown(source)
  }
  catch {
    throw new RuntimeFault('MARKDOWN_PARSE_FAILED', 'Cannot safely parse this Markdown.')
  }
  // 先记录定义，以便前向引用能在使用处解析。
  const definitions = new Map<string, string>()
  // 尚未归属标题的独占行锚点。
  const anchors = new Map<number, string>()
  // 按源码位置排列的出站链接。
  const links: Link[] = []
  for (const node of walk(tree)) {
    if (node.type === 'definition' && !definitions.has(node.identifier))
      definitions.set(node.identifier, node.url)
    if (node.type !== 'html')
      continue
    const line = node.position!.start.line - 1
    // 完整行约束避免误认行内 HTML。
    const text = source.slice(lines[line], lines[line + 1]).trimEnd()
    // 只接受空 a 标签的单一身份属性。
    const match = /^ {0,3}<a\s+(?:id|name)\s*=\s*(["'])([^\s"'<>]+)\1\s*>[ \t]*<\/a>$/i.exec(text)
    if (match && node.value.startsWith('<') && !node.value.startsWith('</'))
      anchors.set(line, match[2]!)
  }
  for (const node of walk(tree)) {
    if (node.type === 'link' || node.type === 'linkReference') {
      // 保留 Markdown 解析后的 URI，引用解析阶段仅解码一次。
      const href = node.type === 'link' ? node.url : definitions.get(node.identifier)
      if (href !== undefined)
        links.push({ href, startByte: offsets[node.position!.start.offset!]! })
    }
  }
  // 按文档顺序排列的实际节。
  const sections: Section[] = []
  // 显式地址优先于普通标题片段。
  const targets: Markdown['targets'] = new Map()
  // 常见标题片段仅在目标唯一时提供定位。
  const titles: Markdown['titles'] = new Map()
  // 仅文档顶层标题参与分段，引用块及列表示例不改变外层结构。
  const stack: Section[] = []
  for (const node of tree.children) {
    if (node.type !== 'heading')
      continue
    let line = node.position!.start.line - 1
    // 主锚点在前，其余名称指向同一节。
    const names: string[] = []
    // Setext 标题可能与上方锚点同属一个段落。
    let firstTitle = line
    while (anchors.has(firstTitle) && firstTitle < node.position!.end.line - 1) {
      names.push(anchors.get(firstTitle)!)
      anchors.delete(firstTitle++)
    }
    while (line > 0) {
      let prior = line - 1
      if (!source.slice(lines[prior], lines[line]).trim())
        prior--
      if (!anchors.has(prior))
        break
      names.unshift(anchors.get(prior)!)
      anchors.delete(prior)
      line = prior
    }
    // 起点包含关联的空锚点。
    const startByte = offsets[lines[line]!]!
    while (stack.length && stack.at(-1)!.level >= node.depth)
      stack.pop()!.endByte = startByte
    // 最近的较低级别标题是直接父级。
    const parent = stack.at(-1)
    // 仅提取可读标题，不渲染 HTML。
    const title = headingText(node, { includeHtml: false }).trim()
    // 子树结束位置在出栈时收窄。
    const section: Section = {
      sectionId: `h${node.depth}-${sections.length + 1}`,
      title,
      level: node.depth,
      ...(parent ? { parent } : {}),
      anchors: names,
      startByte,
      headingByte: offsets[lines[firstTitle]!]!,
      headingEndByte: offsets[node.position!.end.offset!]!,
      endByte: size,
      directEndByte: size,
      children: [],
      blocks: [],
    }
    for (const name of names)
      register(targets, name, section)
    // 兼容常见标题片段；非唯一时保留歧义，绝不推断业务区。
    for (const name of new Set([title, title.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s_-]/gu, '').replace(/\s/g, '-')])) {
      if (name)
        register(titles, name, section)
    }
    parent?.children.push(section)
    stack.push(section)
    sections.push(section)
  }
  // 首个标题前的实质内容独立形成前言。
  const first = sections[0]?.startByte ?? size
  if (!sections.length || bytes.subarray(0, first).toString().trim()) {
    sections.unshift({ sectionId: 'preamble', title: '', level: 0, anchors: [], blocks: [], children: [], startByte: 0, headingByte: 0, headingEndByte: 0, directEndByte: first, endByte: first })
  }
  else {
    sections[0]!.startByte = 0
  }
  for (const [index, section] of sections.entries())
    section.directEndByte = sections[index + 1]?.startByte ?? size
  let owner = 0
  for (const [line, name] of anchors) {
    // 未归属锚点的真实位置。
    const startByte = offsets[lines[line]!]!
    while (sections[owner]!.directEndByte <= startByte)
      owner++
    // 只查看紧邻的目标行，不跨段认领标题。
    const next = source.slice(lines[line + 1] ?? source.length, lines[line + 3]).trimStart()
    // 列表入口单列，其他情况保守标为普通块。
    const target = /^(?:[-+*]|\d+[.)])\s/.test(next) ? 'list' : 'block'
    sections[owner]!.blocks.push({ name, startByte, target })
    register(targets, name, 'block')
  }
  // 只读视图不额外计算正文；代码、HTML 注释和伪表头均不足以充当说明。
  const content: number[] = []
  // 仅在写作检查与增长分析时提取正文结构画像。
  const profile = inspectContent ? extractProfile(tree) : undefined
  if (inspectContent) {
    for (const node of tree.children) {
      if (hasProse(node))
        content.push(offsets[node.position!.start.offset!]!)
    }
  }
  return { bytes, sections, links, targets, titles, content, ...(profile ? { profile } : {}) }
}

/**
 * 在单次请求内按路径缓存文档解析结果和引用目标，不递归展开链接。
 * @remarks 只读查询及升级检查时构造，使用完毕即释放。
 */
export class MarkdownIndex {
  /** 只解析命中的正式或候选文档。 */
  private readonly cache = new Map<string, Markdown>()
  /** 链接始终使用正式路径，候选树不会误查 live 文档。 */
  private readonly paths: Map<string, ContextDocument>

  /**
   * 建立当前快照的路径映射。
   * @param graph - 已校验的知识图。
   * @param inspectContent - 写作检查时附带正文起点。
   * @remarks 查询准备阶段，仅初始化内存，不主动抛出业务异常。
   */
  constructor(graph: KnowledgeGraph, private readonly inspectContent = false) {
    this.paths = new Map([...graph.documents.values()].map(doc => [doc.path, doc]))
  }

  /**
   * 获取一篇文档的派生视图。
   * @param doc - 所选文档。
   * @returns 本次查询复用的解析结果。
   * @throws 传播 Markdown 解析错误。
   * @remarks 读取或解析片段目标时调用。
   */
  view(doc: ContextDocument): Markdown {
    // 同篇多次引用共享解析结果。
    let view = this.cache.get(doc.id)
    if (!view) {
      view = parseMarkdown(doc.rawBody, this.inspectContent)
      this.cache.set(doc.id, view)
    }
    return view
  }

  /**
   * 解析一条链接；不读取普通文件的内容，也不访问网络。
   * @param root - 仓库根目录。
   * @param from - 链接所在文件的仓库相对路径。
   * @param link - Markdown 解析器给出的目标与字节位置。
   * @returns 分类、可定位的正式目标或明确失败原因。
   * @throws 非路径类的意外读取故障继续传播。
   * @remarks 引用投影和升级预览阶段调用。
   */
  async resolve(root: string, from: string, link: Link): Promise<JsonObject> {
    const { href } = link
    // 保留链接出现位置和 Markdown 原目标。
    const base = { href, startByte: link.startByte }
    if (/^(?:https?:|mailto:|\/\/)/i.test(href))
      return { ...base, kind: 'external' }
    if (/^[a-z][\w+.-]*:/i.test(href))
      return { ...base, kind: 'unresolved', reason: 'UNSAFE_SCHEME' }
    try {
      const hash = href.indexOf('#')
      // 先分离 URI 组成部分再解码，保留编码后的文件名字符。
      const file = decodeURIComponent((hash < 0 ? href : href.slice(0, hash)).split('?')[0]!)
      // 显式名称按大小写精确匹配。
      const fragment = hash < 0 ? '' : decodeURIComponent(href.slice(hash + 1))
      if (/^(?:\/|[a-z]:)/i.test(file) || file.includes('\\') || /\p{Cc}/u.test(file + fragment))
        throw new RuntimeFault('PATH_INVALID', 'Unsafe local link.')
      // 相对于当前文档所在目录解析，随后检查根边界。
      const target = file ? path.posix.join(path.posix.dirname(from), file) : from
      assertSafeRelativePath(target)
      if (/^(?:\.git|\.scratch)(?:\/|$)/.test(target))
        throw new RuntimeFault('PATH_FORBIDDEN', 'Private path.')
      // 仅正式图中的文件能提供 Document 身份。
      const doc = this.paths.get(target)
      if (!doc) {
        if (!target.startsWith('context/') && (await lstatRepositoryPath(root, target))?.isFile())
          return { ...base, kind: 'file', path: target, ...(fragment ? { fragment } : {}) }
        return { ...base, kind: 'unresolved', reason: 'TARGET_MISSING', ...(target.startsWith('context/') && { path: target }) }
      }
      // 跨篇定位只携带身份，不拉取目标正文。
      const identity = { ...base, targetDocumentId: doc.id }
      if (!fragment)
        return { ...identity, kind: 'document' }
      // 仅有片段时才解析目标文档。
      const view = this.view(doc)
      // 显式目标优先，歧义不可回退到同名标题。
      const explicit = view.targets.has(fragment)
      // 解析结果可表示标题、块目标、歧义或缺失。
      const section = explicit ? view.targets.get(fragment) : view.titles.get(fragment)
      if (!section)
        return { ...identity, kind: 'unresolved', fragment, reason: section === null ? 'ANCHOR_AMBIGUOUS' : 'FRAGMENT_MISSING' }
      return {
        ...identity,
        kind: target === from ? 'fragment' : 'document-fragment',
        fragment,
        targetType: section === 'block' ? 'block' : explicit ? 'anchor' : 'title',
        ...(section === 'block' ? {} : { targetSectionId: section.sectionId }),
      }
    }
    catch (error) {
      if (error instanceof URIError)
        return { ...base, kind: 'unresolved', reason: 'INVALID_ENCODING' }
      if (error instanceof RuntimeFault && error.code.startsWith('PATH_'))
        return { ...base, kind: 'unresolved', reason: error.code }
      throw error
    }
  }
}
