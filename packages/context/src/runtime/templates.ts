// 正式文档的持久化格式，独立于写作规范版本。
export const DOCUMENT_SCHEMA = 'plugydown.context.document/v1'
// 请求默认采用的写作规则，开始事务时固化到清单中。
export const WRITING_SPEC = 2
// 领域入口只允许放在领域根目录，子文档目录由类型唯一确定。
export const DOCUMENT_CATEGORIES = {
  domain: '',
  architecture: 'design',
  decision: 'design',
  guide: 'manual',
  reference: 'manual',
  reflection: 'reflections',
} as const

/** 正式文档允许使用的种类，决定其合法物理目录。 */
export type DocumentKind = keyof typeof DOCUMENT_CATEGORIES
// 协议选择器与文档解析共用同一组种类。
export const DOCUMENT_KINDS = Object.keys(DOCUMENT_CATEGORIES) as DocumentKind[]
// 占位标题与模板同步，保留占位标题不算完成写作。
export const PLACEHOLDER_TITLE = 'Title'
// 生成的说明文字必须由实际路由描述替换。
export const PLACEHOLDER_DESCRIPTION = '<description>'

// 必需的二级章节有固定顺序，标题仅为可本地化的默认值。正文示例与校验共用此表。
export const REQUIRED_SECTIONS = {
  domain: [
    ['ctx-scope', 'Ownership and exclusions', 'What belongs to this domain and what belongs elsewhere?'],
    ['ctx-tasks', 'Route by task', 'Which task leads to which explicit answer and its exceptions?'],
  ],
  architecture: [
    ['ctx-mechanism', 'Responsibilities and mechanisms', 'Which component owns each step and how does information flow?'],
    ['ctx-invariants', 'Invariants and failure boundaries', 'What must remain true, including on failure or retry?'],
    ['ctx-evidence', 'Verification and evidence', 'Which sources or tests verify the mechanism and its limits?'],
  ],
  decision: [
    ['ctx-decision', 'Decision', 'What was adopted and where does it apply?'],
    ['ctx-rationale', 'Rationale and trade-offs', 'Which alternatives were considered and why was this choice made?'],
    ['ctx-boundary', 'Consequences and limits', 'When should the decision be revisited?'],
  ],
  guide: [
    ['ctx-applicability', 'When to use this guide', 'When should this procedure be used or avoided?'],
    ['ctx-procedure', 'Procedure', 'What are the prerequisites, actions and stop conditions?'],
    ['ctx-acceptance', 'Acceptance criteria', 'What observable outcome proves completion?'],
    ['ctx-evidence', 'Verification and evidence', 'How can a maintainer check success and failure?'],
  ],
  reference: [
    ['ctx-scope', 'Applicability', 'Which inputs and callers does this contract cover?'],
    ['ctx-contract', 'Exact contract', 'Which exact values are accepted and what happens on rejection?'],
    ['ctx-evidence', 'Authoritative sources', 'Where is the contract defined and tested?'],
  ],
  reflection: [
    ['ctx-trigger', 'Trigger', 'What recurring situation prompted the investigation?'],
    ['ctx-pattern', 'Observed outcome', 'Which observed result is supported by evidence?'],
    ['ctx-cause', 'Cause', 'What explains that result and what remains uncertain?'],
    ['ctx-correction', 'Correction', 'What should be repeated or corrected and how can it be verified?'],
    ['ctx-boundary', 'Reuse boundary and counterexamples', 'When would this advice give the wrong result?'],
  ],
} as const satisfies Record<DocumentKind, readonly (readonly [string, string, string])[]>

// 仅由一个领域承载，独立于普通领域的固定章节。
export const REPOSITORY_GUIDE = 'ctx-repo-guide'

/**
 * 从写作检查的规则生成新文档所需的路径、头部与正文模板。
 * @param kind - 已通过协议白名单验证的文档类型。
 * @returns 路径模式、YAML 骨架、各节问题与正文，领域另附可选的全仓指南片段。
 * @throws 合法种类下不主动抛出异常。
 * @remarks 写作前按需读取，无需业务仓库就绪，不接触文件系统。
 */
export function writingTemplate(kind: DocumentKind) {
  // 占位符只给出合法布局，实际身份、说明与来源必须由编写者核实。
  const category = DOCUMENT_CATEGORIES[kind]
  // 该路径以仓库为基准，实际编辑时必须映射到候选根。
  const pathPattern = category ? `context/<domain>/${category}/<name>.md` : 'context/<domain>/domain.md'
  // 新文档默认使用文件短名构造身份，重命名时无需更改现有 ID。
  const id = category ? '<domain>.<name>' : '<domain>'
  // 可选的来源和关系由宿主根据真实证据补充。
  const frontMatter = `---\nschema: ${DOCUMENT_SCHEMA}\nid: ${id}\ndescription: "${PLACEHOLDER_DESCRIPTION}"\nkind: ${kind}\ndomain: <domain>\n---\n`
  // 写作问题单独交付，避免将填写说明写入业务文档。
  const questions: Record<string, string> = Object.fromEntries(REQUIRED_SECTIONS[kind].map(([anchor, , question]) => [anchor, question]))
  if (!category)
    questions[REPOSITORY_GUIDE] = 'Which repository-wide development and verification rules must contributors follow?'
  // 每个独立标题后预留一段必须替换的直属正文。
  const sections = REQUIRED_SECTIONS[kind].map(([anchor, title]) => `<a id="${anchor}"></a>\n## ${title}\n\nTODO\n`)
  return {
    spec: WRITING_SPEC,
    kind,
    pathPattern,
    frontMatter,
    questions,
    body: [`# ${PLACEHOLDER_TITLE}\n\nTODO\n`, ...sections].join('\n'),
    ...(kind === 'domain' && { repositoryGuide: `<a id="${REPOSITORY_GUIDE}"></a>\n## Repository development guide\n\nTODO\n` }),
  }
}
