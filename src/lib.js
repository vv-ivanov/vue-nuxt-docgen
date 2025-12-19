const fs = require('fs')
const path = require('path')

// --- Interfaces (Contracts) ---

/**
 * Interface for reading content
 */
class IReader {
	read (source) { throw new Error('Not implemented') }
}

/**
 * Interface for parsing content
 */
class IParser {
	parse (content, sourceInfo) { throw new Error('Not implemented') }
}

/**
 * Interface for formatting output
 */
class IFormatter {
	format (data) { throw new Error('Not implemented') }
}

/**
 * Interface for writing content
 */
class IWriter {
	write (target, content) { throw new Error('Not implemented') }
}

// --- Implementations ---

class FileReader extends IReader {
	read (filePath) {
		if (!fs.existsSync(filePath)) {
			throw new Error(`File not found: ${filePath}`)
		}
		return fs.readFileSync(filePath, 'utf-8')
	}
}

class FileWriter extends IWriter {
	write (filePath, content) {
		const dir = path.dirname(filePath)
		if (!fs.existsSync(dir)) {
			fs.mkdirSync(dir, { recursive: true })
		}
		fs.writeFileSync(filePath, content, 'utf-8')
		console.log(`Documentation generated at: ${filePath}`)
	}
}

// --- Domain Logic: Parsers ---

/**
 * Single Responsibility: Parsing JSDoc comments
 */
class JSDocParser {
	static parse (raw) {
		const lines = raw.split('\n').map(l => l.replace(/^\s*\*\s?/, '').trim())
		const description = []
		const tags = []
		let currentTag = null

		lines.forEach((line) => {
			if (line.startsWith('@')) {
				const match = line.match(/^@(\w+)(?:\s+(.*))?$/)
				if (match) {
					currentTag = { name: match[1], content: match[2] || '' }
					tags.push(currentTag)
				}
			} else if (currentTag) {
				currentTag.content += (currentTag.content ? '\n' : '') + line
			} else if (line) {
				description.push(line)
			}
		})

		return { description: description.join('\n').trim(), tags }
	}
}

/**
 * Single Responsibility: Parsing TypeScript/JavaScript specific structures
 * (Interfaces, functions, variables)
 */
class ScriptParser {
	constructor () {
		this.jsDocParser = JSDocParser
	}

	/**
	 * @param {string} content - Script content
	 * @param {Object} context - Metadata like known interface names for props/emits
	 */
	parse (content, context = {}) {
		const blocks = []
		const regex = /\/\*\*([\s\S]*?)\*\//g
		let match
		let lastIndex = 0

		while ((match = regex.exec(content)) !== null) {
			if (match.index < lastIndex) { continue }

			const commentRaw = match[1]
			const jsDoc = this.jsDocParser.parse(commentRaw)
			const endIndex = match.index + match[0].length
			const nextContent = content.slice(endIndex).trim()

			// 1. Try to parse as Interface
			if (nextContent.startsWith('interface')) {
				const interfaceBlock = this._parseInterface(nextContent, content, endIndex, jsDoc, context)
				if (interfaceBlock) {
					blocks.push(interfaceBlock.block)
					lastIndex = interfaceBlock.newIndex
					regex.lastIndex = lastIndex
					continue
				}
			}

			// 2. Parse as Generic Block (Function, Variable)
			const nextLineEnd = nextContent.indexOf('\n')
			const nextLine = nextContent.slice(0, nextLineEnd > -1 ? nextLineEnd : undefined).trim()
			
			// Heuristic: File level comment
			// If this is the first block and has no code context or explicit tag
			const isFileLevel = context.isFirstBlock && (!nextLine || nextLine.startsWith('import') || nextLine.startsWith('/**'))
			
			if (isFileLevel || jsDoc.tags.some(t => t.name === 'file')) {
				blocks.push({
					category: 'component', // Reuse component category for file description
					name: 'File Description',
					description: jsDoc.description,
					tags: jsDoc.tags
				})
			} else {
				blocks.push({
					category: 'logic',
					type: 'generic',
					description: jsDoc.description,
					tags: jsDoc.tags,
					context: nextLine
				})
			}
			
			context.isFirstBlock = false
		}
		return blocks
	}

	_parseInterface (nextContent, fullContent, startIndex, jsDoc, context) {
		const interfaceMatch = nextContent.match(/^interface\s+(\w+)/)
		if (!interfaceMatch) { return null }

		const interfaceName = interfaceMatch[1]
		const { bodyEndIndex, properties } = this._parseInterfaceBody(fullContent, startIndex)

		if (bodyEndIndex === -1) { return null }

		// Apply defaults if this is the Props interface
		if (context.propsInterfaceName === interfaceName && context.defaults) {
			this._applyDefaults(properties, context.defaults)
		}

		// Determine category
		let category = 'types'
		if (interfaceName === context.propsInterfaceName) { category = 'props' } else if (interfaceName === context.emitsInterfaceName) { category = 'emits' }

		return {
			block: {
				category,
				type: 'interface',
				name: interfaceName,
				description: jsDoc.description,
				tags: jsDoc.tags,
				properties
			},
			newIndex: bodyEndIndex + 1
		}
	}

	_parseInterfaceBody (content, startIndex) {
		const openBraceIndex = content.indexOf('{', startIndex)
		if (openBraceIndex === -1) { return { bodyEndIndex: -1, properties: [] } }

		let openBraces = 0
		let bodyEndIndex = -1
		
		for (let i = openBraceIndex; i < content.length; i++) {
			if (content[i] === '{') { openBraces++ } else if (content[i] === '}') { openBraces-- }
			if (openBraces === 0) {
				bodyEndIndex = i
				break
			}
		}

		if (bodyEndIndex === -1) { return { bodyEndIndex: -1, properties: [] } }

		const body = content.slice(openBraceIndex + 1, bodyEndIndex)
		const props = this._extractProperties(body)

		return { bodyEndIndex, properties: props }
	}

	_extractProperties (body) {
		const props = []
		// Regex: /** doc */ name?: type; OR /** doc */ (args): type;
		const propRegex = /\/\*\*([\s\S]*?)\*\/(?:[\s\r\n]|(?:\/\/.*[\r\n]+))*(?:(\w+\??)\s*:\s*([^;]+)|(\(.*\))\s*:\s*([^;]+));/g
		
		let match
		while ((match = propRegex.exec(body)) !== null) {
			const jsDoc = this.jsDocParser.parse(match[1])
			let name = match[2]
			let type = match[3]
			const callSignatureArgs = match[4]
			const callSignatureRet = match[5]

			if (!name && callSignatureArgs) {
				// Handle Call Signatures (Events)
				const { cleanName, cleanType } = this._parseCallSignature(callSignatureArgs, callSignatureRet)
				name = cleanName
				type = cleanType
			}

			props.push({
				name,
				type: type ? type.trim().replace(/\s+/g, ' ') : 'unknown',
				description: jsDoc.description,
				tags: jsDoc.tags
			})
		}
		return props
	}

	_parseCallSignature (args, returnType) {
		const eventNameMatch = args.match(/e:\s*'([^']+)'/)
		if (eventNameMatch) {
			const name = eventNameMatch[1]
			const cleanArgs = args.replace(/e:\s*'[^']+'\s*,?\s*/, '')
			return { cleanName: name, cleanType: `${cleanArgs} => ${returnType}` }
		}
		return { cleanName: 'call signature', cleanType: `${args} => ${returnType}` }
	}

	_applyDefaults (properties, defaults) {
		properties.forEach((p) => {
			const cleanName = p.name.replace(/\?$/, '')
			if (defaults[cleanName] !== undefined) {
				if (!p.tags.find(t => t.name === 'default')) {
					p.tags.push({ name: 'default', content: defaults[cleanName] })
				}
			}
		})
	}
}

/**
 * Single Responsibility: Parsing Vue Template Slots
 */
class VueSlotParser {
	constructor () {
		this.jsDocParser = JSDocParser
	}

	parse (templateContent) {
		const blocks = []
		const slotRegex = /<slot\s*([^>]*?)\/?>/g
		let match

		while ((match = slotRegex.exec(templateContent)) !== null) {
			const slotIndex = match.index
			const attrs = match[1]
			
			// Extract name
			const nameMatch = attrs.match(/name="([^"]+)"/)
			const name = nameMatch ? nameMatch[1] : 'default'

			// Extract description from preceding comment
			const { description, tags } = this._findPrecedingComment(templateContent, slotIndex)

			blocks.push({
				category: 'slots',
				name,
				description: description || 'No description provided',
				tags
			})
		}
		return blocks
	}

	_findPrecedingComment (content, index) {
		const precedingContent = content.slice(0, index).trimEnd()
		if (precedingContent.endsWith('-->')) {
			const commentStart = precedingContent.lastIndexOf('<!--')
			if (commentStart !== -1) {
				const commentRaw = precedingContent.slice(commentStart + 4, precedingContent.length - 3)
				if (commentRaw.includes('@slot') || commentRaw.trim().length > 0) {
					// Hack to reuse JSDoc parser
					const fakeJSDoc = commentRaw.split('\n').map(l => '* ' + l).join('\n')
					const jsDoc = this.jsDocParser.parse(fakeJSDoc)
					
					// Prefer @slot content if available, else description
					const slotTag = jsDoc.tags.find(t => t.name === 'slot')
					let description = jsDoc.description
					if (slotTag && !description) { description = slotTag.content }

					return { description, tags: jsDoc.tags }
				}
			}
		}
		return { description: '', tags: [] }
	}
}

/**
 * Strategy: Parsing Vue Files
 */
class VueParserStrategy {
	constructor () {
		this.scriptParser = new ScriptParser()
		this.slotParser = new VueSlotParser()
	}

	canParse (filePath) {
		return filePath.endsWith('.vue')
	}

	parse (content) {
		const blocks = []

		const scriptContent = this._extractSection(content, 'script')
		const templateContent = this._extractSection(content, 'template')

		// Vue Metadata
		const propsInterfaceName = this._findGenericType(scriptContent, 'defineProps')
		const emitsInterfaceName = this._findGenericType(scriptContent, 'defineEmits')
		const defaults = this._parseDefaults(scriptContent)

		// Parse Script
		if (scriptContent) {
			const scriptBlocks = this.scriptParser.parse(scriptContent, {
				propsInterfaceName,
				emitsInterfaceName,
				defaults,
				isFirstBlock: false // Usually first block in script setup is not file header
			})
			
			// Post-process for component description
			// In Vue, often the component description is a detached comment block in the script
			scriptBlocks.forEach((b) => {
				const displayName = b.tags.find(t => t.name === 'displayName')
				if (displayName) {
					b.category = 'component'
					b.name = displayName.content
				}
			})
			
			blocks.push(...scriptBlocks)
		}

		// Parse Slots
		if (templateContent) {
			blocks.push(...this.slotParser.parse(templateContent))
		}

		return blocks
	}

	_extractSection (content, tag) {
		const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i')
		const match = content.match(regex)
		return match ? match[1] : ''
	}

	_findGenericType (content, macro) {
		const regex = new RegExp(`${macro}\\s*<\\s*(\\w+)\\s*>`)
		const match = content.match(regex)
		return match ? match[1] : null
	}

	_parseDefaults (content) {
		const regex = /withDefaults\s*\(\s*defineProps\s*<[^>]+>\s*\(\)\s*,\s*({[\s\S]*?})\s*\)/
		const match = content.match(regex)
		if (!match) { return {} }

		const defaults = {}
		const lines = match[1].split('\n')
		
		lines.forEach((line) => {
			const trimmed = line.trim()
			if (!trimmed || trimmed.startsWith('//')) { return }

			const propMatch = trimmed.match(/^(\w+)\s*:\s*(.+?)(?:,)?$/)
			if (propMatch) {
				let value = propMatch[2]
				if (value.endsWith(',')) { value = value.slice(0, -1) }
				if ((value.startsWith('\'') && value.endsWith('\'')) || (value.startsWith('"') && value.endsWith('"'))) {
					value = value.slice(1, -1)
				}
				defaults[propMatch[1]] = value
			}
		})
		return defaults
	}
}

/**
 * Strategy: Parsing TS/JS Files
 */
class ScriptParserStrategy {
	constructor () {
		this.scriptParser = new ScriptParser()
	}

	canParse (filePath) {
		return filePath.endsWith('.ts') || filePath.endsWith('.js')
	}

	parse (content) {
		return this.scriptParser.parse(content, { isFirstBlock: true })
	}
}

/**
 * Facade: Universal Parser
 * Open/Closed Principle: Can add more strategies
 */
class UniversalParser extends IParser {
	constructor () {
		super()
		this.strategies = [
			new VueParserStrategy(),
			new ScriptParserStrategy()
		]
	}

	parse (content, filePath) {
		for (const strategy of this.strategies) {
			if (strategy.canParse(filePath)) {
				return strategy.parse(content)
			}
		}
		// Fallback: Try script parser if extension unknown
		return new ScriptParserStrategy().parse(content)
	}
}

/**
 * Markdown Formatter
 */
class MarkdownFormatter extends IFormatter {
	format (blocks, fileInfo = {}) {
		const title = this._determineTitle(blocks, fileInfo)
		let md = `# ${title}\n\n`

		const categories = {
			component: blocks.find(b => b.category === 'component'),
			props: blocks.filter(b => b.category === 'props'),
			emits: blocks.filter(b => b.category === 'emits'),
			slots: blocks.filter(b => b.category === 'slots'),
			logic: blocks.filter(b => b.category === 'logic'),
			types: blocks.filter(b => b.category === 'types')
		}

		if (categories.component) {
			md += this._formatComponent(categories.component)
		}

		if (categories.props.length) {
			md += '## Props\n\n'
			categories.props.forEach((p) => {
				md += `${p.description}\n\n`
				md += this._renderTable(p.properties, [ 'Name', 'Type', 'Description', 'Default' ])
			})
		}

		if (categories.emits.length) {
			md += '## Events\n\n'
			categories.emits.forEach((e) => {
				md += `${e.description}\n\n`
				md += this._renderTable(e.properties, [ 'Name', 'Type', 'Description' ])
			})
		}

		if (categories.slots.length) {
			md += '## Slots\n\n'
			md += '| Name | Description |\n| :--- | :--- |\n'
			categories.slots.forEach((s) => {
				md += `| \`${s.name}\` | ${this._formatText(s.description)} |\n`
			})
			md += '\n'
		}

		if (categories.logic.length) {
			md += '## Logic & Methods\n\n'
			categories.logic.forEach((l) => {
				const name = this._extractNameFromContext(l.context)
				md += `### ${name}\n\n`
				md += `${this._formatText(l.description)}\n\n`
				md += this._renderTags(l.tags)
				if (l.context) { md += `> \`${l.context}\`\n\n` }
				md += '---\n\n'
			})
		}

		if (categories.types.length) {
			md += '## Types\n\n'
			categories.types.forEach((t) => {
				md += `### ${t.name}\n\n`
				md += `${t.description}\n\n`
				md += this._renderTable(t.properties, [ 'Property', 'Type', 'Description' ])
				md += '---\n\n'
			})
		}

		return md
	}

	_determineTitle (blocks, fileInfo) {
		// 1. Try to find @displayName in component block
		const componentBlock = blocks.find(b => b.category === 'component')
		
		if (componentBlock && componentBlock.name && componentBlock.name !== 'File Description') {
			return componentBlock.name
		}

		// 2. Try to find @module or @file tag
		const fileBlock = blocks.find(b => b.tags && (b.tags.some(t => t.name === 'module') || b.tags.some(t => t.name === 'file')))
		if (fileBlock) {
			const moduleTag = fileBlock.tags.find(t => t.name === 'module')
			if (moduleTag && moduleTag.content) { return moduleTag.content }
		}

		// 3. Use filename without extension
		if (fileInfo.path) {
			const name = path.basename(fileInfo.path, path.extname(fileInfo.path))
			// Capitalize first letter if it looks like a component/class
			return name.charAt(0).toUpperCase() + name.slice(1)
		}

		return 'Documentation'
	}

	_formatComponent (component) {
		let md = ''
		let desc = component.description
		const descTag = component.tags.find(t => t.name === 'description')
		if (descTag) {
			desc = (desc ? desc + '\n\n' : '') + descTag.content
		}
		
		md += `${this._formatText(desc)}\n\n`
		md += this._renderTags(component.tags)
		md += '---\n\n'
		return md
	}

	_renderTable (properties, headers) {
		if (!properties || properties.length === 0) { return '' }
		
		let md = `| ${headers.join(' | ')} |\n`
		md += `| ${headers.map(() => ':---').join(' | ')} |\n`

		properties.forEach((prop) => {
			const name = `\`${prop.name}\``
			const type = `\`${prop.type.replace(/\|/g, '\\|')}\``
			const desc = this._formatText(prop.description)
			const defaultTag = prop.tags.find(t => t.name === 'default')
			const defaultVal = defaultTag ? `\`${defaultTag.content.trim()}\`` : '-'

			const row = [ name, type, desc ]
			if (headers.includes('Default')) { row.push(defaultVal) }

			md += `| ${row.join(' | ')} |\n`
		})
		md += '\n'
		return md
	}

	_renderTags (tags) {
		let md = ''
		tags.forEach((tag) => {
			if (tag.name === 'example') {
				md += `**Example:**\n\`\`\`vue\n${tag.content}\n\`\`\`\n`
			} else if ([ 'displayName', 'description', 'file', 'module' ].includes(tag.name)) {
				// Skip
			} else if (tag.name === 'author') {
				md += `**Author:** ${tag.content}\n\n`
			} else {
				md += `- **@${tag.name}**: ${tag.content}\n`
			}
		})
		return md
	}

	_formatText (text) {
		return text ? text.replace(/\n/g, '<br>') : ''
	}

	_extractNameFromContext (context) {
		if (!context) { return 'Block' }
		const match = context.match(/(?:const|let|var|function|class)\s+(\w+)/)
		return match ? match[1] : context.substring(0, 20) + '...'
	}
}

// --- Application Service ---

class DocGenerator {
	constructor (reader, parser, formatter, writer) {
		this.reader = reader
		this.parser = parser
		this.formatter = formatter
		this.writer = writer
	}

	generate (inputPath, outputPath) {
		try {
			// console.log(`Reading from: ${inputPath}`)
			const content = this.reader.read(inputPath)
			
			// console.log('Parsing content...')
			const parsedData = this.parser.parse(content, inputPath)
			// console.log(`Found ${parsedData.length} comment blocks.`)
			
			if (!parsedData || parsedData.length === 0) {
				// console.log(`Skipping ${inputPath}: No documentation found.`)
				return
			}

			// console.log('Formatting to Markdown...')
			const formattedContent = this.formatter.format(parsedData, { path: inputPath })
			
			// console.log(`Writing to: ${outputPath}`)
			this.writer.write(outputPath, formattedContent)
		} catch (error) {
			console.error(`Generation failed for ${inputPath}:`, error.message)
		}
	}
}

class DirectoryScanner {
	scan (dir, extensions, excludeDirs = [], excludeFiles = []) {
		let results = []
		if (!fs.existsSync(dir)) { return results }
		
		const list = fs.readdirSync(dir)
		list.forEach((file) => {
			const fullPath = path.resolve(dir, file)
			const stat = fs.statSync(fullPath)
			
			if (stat && stat.isDirectory()) {
				if (!excludeDirs.includes(file)) {
					results = results.concat(this.scan(fullPath, extensions, excludeDirs, excludeFiles))
				}
			} else if (extensions.some(ext => file.endsWith(ext))) {
				// Check excludeFiles patterns
				const isExcluded = excludeFiles.some((pattern) => {
					// Simple glob-to-regex conversion for *
					// Escape special regex chars except *
					const escapeRegex = str => str.replace(/([.+^${}()|\[\]\/\\])/g, '\\$1')
					const regexString = '^' + escapeRegex(pattern).replace(/\*/g, '.*') + '$'
					return new RegExp(regexString).test(file)
				})
				
				if (!isExcluded) {
					results.push(fullPath)
				}
			}
		})
		return results
	}
}

class BatchDocGenerator {
	constructor (generator, scanner) {
		this.generator = generator
		this.scanner = scanner
	}

	run (config) {
		const inputDirs = Array.isArray(config.inputDir) ? config.inputDir : [ config.inputDir ]
		const outputDir = path.resolve(process.cwd(), config.outputDir)
		const extensions = config.extensions || [ '.vue', '.ts', '.js' ]
		const excludeDirs = config.excludeDir || config.exclude || [ 'node_modules', '.git', 'dist' ]
		const excludeFiles = config.excludeFiles || []

		console.log('Starting batch generation...')
		console.log(`Output: ${outputDir}`)

		inputDirs.forEach((dirRaw) => {
			const inputDir = path.resolve(process.cwd(), dirRaw)
			
			if (!fs.existsSync(inputDir)) {
				console.warn(`Input directory not found: ${inputDir}`)
				return
			}

			console.log(`Scanning: ${inputDir}`)
			const files = this.scanner.scan(inputDir, extensions, excludeDirs, excludeFiles)
			console.log(`Found ${files.length} files in ${dirRaw}.`)

			// Use the directory name as the root for output to preserve separation
			const inputDirName = path.basename(inputDir)

			files.forEach((file) => {
				const relativePath = path.relative(inputDir, file)
				const parsedPath = path.parse(relativePath)
				// Preserve structure but change extension to .md
				const newRelativePath = path.join(parsedPath.dir, parsedPath.name + '.md')
				// Add inputDirName to path
				const outputPath = path.join(outputDir, inputDirName, newRelativePath)
				
				this.generator.generate(file, outputPath)
			})
		})
		
		console.log('Batch generation completed.')
	}
}

module.exports = {
	IReader,
	IParser,
	IFormatter,
	IWriter,
	FileReader,
	FileWriter,
	JSDocParser,
	ScriptParser,
	VueSlotParser,
	VueParserStrategy,
	ScriptParserStrategy,
	UniversalParser,
	MarkdownFormatter,
	DocGenerator,
	DirectoryScanner,
	BatchDocGenerator
}
