import path from 'path'

/**
 * Markdown Formatter
 */
export class MarkdownFormatter {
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
		// Extract name ignoring export, async, keywords
		const match = context.match(/^(?:export\s+)?(?:async\s+)?(?:const|let|var|function|class|interface|type)?\s*([^\s({]+)/)
		return match ? match[1] : context.substring(0, 30) + '...'
	}
}
