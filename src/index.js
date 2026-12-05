// Public library API.
export { parsePrd, classifyHeading, parseStory } from './parse.js';
export { ingestText, ingestFile, htmlToMarkdown } from './ingest.js';
export { toEars, buildScenarios, parseGwt } from './ears.js';
export { compile, headline, assignIds } from './model.js';
export { compileText, emit, parseTarget } from './generate.js';
export { emitSpecKit } from './emit/speckit.js';
export { emitOpenSpec } from './emit/openspec.js';
export { toTerminal, toMarkdown, toJson, toHtml, toSarif, toSvg, badge } from './report/index.js';
export { sync, formatSync, readLock } from './sync.js';
export { RULES } from './rules/index.js';
export { handleMessage, callTool, TOOLS } from './mcp.js';
export { VERSION } from './version.js';
