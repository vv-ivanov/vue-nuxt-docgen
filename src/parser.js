/**
 * Single Responsibility: Parsing JSDoc comments
 */
export class JSDocParser {
	static parse (raw) {
		const lines = raw.split('\n').map(l => l.replace(/^\s*\*\s?/, '').trim())
		const description = []
		const tags = []
		let currentTag = null

		lines.forEach((line) => {
			if (line.startsWith('@')) {
				const match = line.match(/^@(\w+)(?:\s+(.*))?$/)
				if (match) {
					currentTag = { name: match[1], content: (match[2] || '').trim() }
					tags.push(currentTag)
				}
			} else if (currentTag) {
				currentTag.content += (currentTag.content ? '\n' : '') + line
			} else if (line) {
				description.push(line)
			}
		})

		tags.forEach(t => t.content = t.content.trim())
		return { description: description.join('\n').trim(), tags }
	}
}

/**
 * Single Responsibility: Parsing TypeScript/JavaScript specific structures
 * (Interfaces, functions, variables)
 */
export class ScriptParser {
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
		// Regex: /** doc */ name?: type [;|newline] OR /** doc */ (args): type [;|newline]
		// We allow ; or newline or end of string as terminator
		const propRegex = /\/\*\*([\s\S]*?)\*\/(?:[\s\r\n]|(?:\/\/.*[\r\n]+))*(?:(\w+\??)\s*:\s*([^;\n]+)|(\(.*\))\s*:\s*([^;\n]+))(?=[;\n]|$)/g
		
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
export class VueSlotParser {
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
export class VueParserStrategy {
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
			// If a block has @displayName, we extract it as the component description
			// but we also keep the original block (e.g. if it's Props)
			const componentBlockMatch = scriptBlocks.find(b => b.tags.find(t => t.name === 'displayName'))
			if (componentBlockMatch) {
				const displayNameTag = componentBlockMatch.tags.find(t => t.name === 'displayName')
				blocks.push({
					category: 'component',
					name: displayNameTag.content,
					description: componentBlockMatch.description,
					tags: componentBlockMatch.tags
				})
			}
			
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
export class ScriptParserStrategy {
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
 */
export class UniversalParser {
	constructor () {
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
