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

// 模板与校验共用有序锚点。标题可本地化，问题只引导填写对应章节。
export const REQUIRED_SECTIONS = {
  domain: [
    ['ctx-scope', 'Domain boundaries', 'Where does this domain’s responsibility end and who handles the rest?'],
    ['ctx-tasks', 'Tasks and answers', 'Which explicit heading answers each real task and covers its exceptions?'],
  ],
  architecture: [
    ['ctx-mechanism', 'How it works', 'Which component owns each step and how does data or control flow?'],
    ['ctx-invariants', 'Invariants and failure', 'What must hold on success, failure and retry?'],
    ['ctx-evidence', 'Verification and limits', 'How can the behavior be tested and what remains unverified?'],
  ],
  decision: [
    ['ctx-decision', 'Choice and scope', 'What was adopted and where does it apply?'],
    ['ctx-rationale', 'Reasons and trade-offs', 'Which evidence and trade-offs determined the choice? Include alternatives only when supported by evidence.'],
    ['ctx-boundary', 'Limits and review', 'Where does it stop applying and what would warrant reconsideration?'],
  ],
  guide: [
    ['ctx-applicability', 'Entry conditions', 'What must be true before starting and when should this procedure be avoided?'],
    ['ctx-procedure', 'Steps and stop conditions', 'Who does what next, and when must they stop?'],
    ['ctx-acceptance', 'Acceptance criteria', 'What observable result counts as complete?'],
    ['ctx-evidence', 'Verification and limits', 'How can success and failure be checked, and what remains unverified?'],
  ],
  reference: [
    ['ctx-scope', 'Contract boundaries', 'Which callers or inputs are excluded or handled elsewhere?'],
    ['ctx-contract', 'Inputs and outcomes', 'Which literals or formats decide acceptance, what happens on rejection and where is the full definition?'],
    ['ctx-evidence', 'Verification and limits', 'Which checks exercise this contract and what is untested?'],
  ],
  reflection: [
    ['ctx-trigger', 'Trigger', 'Under which conditions did this situation arise?'],
    ['ctx-pattern', 'Observed outcome', 'What action and result does the evidence show?'],
    ['ctx-cause', 'Explanation', 'What explains the result and what remains uncertain?'],
    ['ctx-correction', 'What to repeat or change', 'Which action should be repeated or corrected and how can it be verified?'],
    ['ctx-boundary', 'Reuse limits', 'When would this advice give the wrong result?'],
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
    questions[REPOSITORY_GUIDE] = 'Which shared decisions or checks need a single entry point? Link to existing rules and checklists.'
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
