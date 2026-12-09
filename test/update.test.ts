import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { updateCmd } from '../src/update.ts'
import { define } from '../src/define.ts'

describe('updateCmd', () => {
    class MockClient {
        pages = {
            updateMarkdown: async ({ page_id, markdown_version }: {
                page_id: string,
                type: 'replace_content',
                replace_content: { new_str: string },
                markdown_version: string
            }) => {
                return {}
            }
        }
        comments = {
            list: async ({ block_id, start_cursor }: { block_id: string, start_cursor: string | null }) => {
                return {
                    results: [],
                    has_more: false,
                    next_cursor: null
                }
            },
            create: async ({ block_id, content }: { block_id: string, content: string }) => {
                return {
                    id: 'mock-comment-id'
                }
            }
        }
    }
    it('should update the page with the markdown content', async (t) => {
        const client = new MockClient()
        const mockUpdateMarkdown = t.mock.method(client.pages, 'updateMarkdown')
        const pageId = 'test-page-id'
        const baseDir = './test-output'
        const nodePath = {
            join: t.mock.fn((...args: string[]) => args.join('/'))
        }
        const nodeFs = {
            readFile: t.mock.fn(async (filePath: string) => '# Mock Markdown Content\n<span prop="value"></span>text')
        }
        await updateCmd({
            client: client as any,
            dataSourceId: 'test-data-source-id',
            pageId: pageId,
            baseDir: baseDir,
            trick: false,
            comment: false,
            commentOnly: false,
            commentPrefix: 'test-prefix',
            nodePath: nodePath as unknown as typeof import('node:path'),
            nodeFs: nodeFs as unknown as typeof import('node:fs/promises')
        })
        assert.deepStrictEqual(nodeFs.readFile.mock.calls.map(call => call.arguments), [[
            `${baseDir}/${define.tryFileName}`, 'utf-8'
        ]])
        assert.deepStrictEqual(mockUpdateMarkdown.mock.calls.map(call => call.arguments), [[
            {
                page_id: pageId,
                type: 'replace_content',
                replace_content: { new_str: '# Mock Markdown Content\n<span prop="value"></span>text' },
                markdown_version: 'v2'
            }
        ]])
    })
    it('should update the page with trick mode', async (t) => {
        const client = new MockClient()
        const mockUpdateMarkdown = t.mock.method(client.pages, 'updateMarkdown')
        const pageId = 'test-page-id'
        const baseDir = './test-output'
        const nodePath = {
            join: t.mock.fn((...args: string[]) => args.join('/'))
        }
        const nodeFs = {
            readFile: t.mock.fn(async (filePath: string) => '# Mock Markdown Content\n<span prop="value"></span>text')
        }
        await updateCmd({
            client: client as any,
            dataSourceId: 'test-data-source-id',
            pageId: pageId,
            baseDir: baseDir,
            trick: true,
            comment: false,
            commentOnly: false,
            commentPrefix: 'test-prefix',
            nodePath: nodePath as unknown as typeof import('node:path'),
            nodeFs: nodeFs as unknown as typeof import('node:fs/promises')
        })
        assert.deepStrictEqual(nodeFs.readFile.mock.calls.map(call => call.arguments), [[
            `${baseDir}/${define.trickFileName}`, 'utf-8'
        ]])
        assert.deepStrictEqual(mockUpdateMarkdown.mock.calls.map(call => call.arguments), [[
            {
                page_id: pageId,
                type: 'replace_content',
                replace_content: { new_str: '# Mock Markdown Content\n<span prop="value">text</span>' },
                markdown_version: 'v2'
            }
        ]])
    })
    it('should update the page with comment mode', async (t) => {
        const client = new MockClient()
        const mockUpdateMarkdown = t.mock.method(client.pages, 'updateMarkdown')
        const mockCreate = t.mock.method(client.comments, 'create')
        const pageId = 'test-page-id'
        const baseDir = './test-output'
        const nodePath = {
            join: t.mock.fn((...args: string[]) => args.join('/'))
        }
        const fileContents = (function* () {
            yield '# Mock Markdown Content\n<span prop="value"></span>text'
            yield JSON.stringify([{ line: 1, ruleId: 'rule-1', message: 'Message 1' }])
        })()
        const nodeFs = {
            readFile: t.mock.fn(async (filePath: string) => fileContents.next().value)
        }
        await updateCmd({
            client: client as any,
            dataSourceId: 'test-data-source-id',
            pageId: pageId,
            baseDir: baseDir,
            trick: true,
            comment: true,
            commentOnly: false,
            commentPrefix: 'test-prefix',
            nodePath: nodePath as unknown as typeof import('node:path'),
            nodeFs: nodeFs as unknown as typeof import('node:fs/promises')
        })
        assert.deepStrictEqual(nodeFs.readFile.mock.calls.map(call => call.arguments), [[
            `${baseDir}/${define.trickFileName}`, 'utf-8'
        ], [
            './test-output/messages.json',
            'utf-8'
        ]])
        assert.deepStrictEqual(mockUpdateMarkdown.mock.calls.map(call => call.arguments), [[
            {
                page_id: pageId,
                type: 'replace_content',
                replace_content: { new_str: '# Mock Markdown Content\n<span prop="value">text</span>' },
                markdown_version: 'v2'
            }
        ]])
        assert.deepStrictEqual(mockCreate.mock.calls.map(call => call.arguments), [
            [
                {
                    markdown: 'test-prefix:&#x20;\n`1: # Mock Markdown Content`\\\nMessage 1 : rule-1\n',
                    markdown_version: 'v2',
                    parent: {
                        block_id: 'test-page-id'
                    }
                }
            ]
        ])
    })
    it('should update the page with comment-only mode', async (t) => {
        const client = new MockClient()
        const mockUpdateMarkdown = t.mock.method(client.pages, 'updateMarkdown')
        const mockCreate = t.mock.method(client.comments, 'create')
        const pageId = 'test-page-id'
        const baseDir = './test-output'
        const nodePath = {
            join: t.mock.fn((...args: string[]) => args.join('/'))
        }
        const fileContents = (function* () {
            yield '# Mock Markdown Content\n<span prop="value"></span>text'
            yield JSON.stringify([{ line: 1, ruleId: 'rule-1', message: 'Message 1' }])
        })()
        const nodeFs = {
            readFile: t.mock.fn(async (filePath: string) => fileContents.next().value)
        }
        await updateCmd({
            client: client as any,
            dataSourceId: 'test-data-source-id',
            pageId: pageId,
            baseDir: baseDir,
            trick: true,
            comment: true,
            commentOnly: true,
            commentPrefix: 'test-prefix',
            nodePath: nodePath as unknown as typeof import('node:path'),
            nodeFs: nodeFs as unknown as typeof import('node:fs/promises')
        })
        assert.deepStrictEqual(nodeFs.readFile.mock.calls.map(call => call.arguments), [[
            `${baseDir}/${define.trickFileName}`, 'utf-8'
        ], [
            './test-output/messages.json',
            'utf-8'
        ]])
        assert.strictEqual(mockUpdateMarkdown.mock.callCount(), 0)
        assert.deepStrictEqual(mockCreate.mock.calls.map(call => call.arguments), [
            [
                {
                    markdown: 'test-prefix:&#x20;\n`1: # Mock Markdown Content`\\\nMessage 1 : rule-1\n',
                    markdown_version: 'v2',
                    parent: {
                        block_id: 'test-page-id'
                    }
                }
            ]
        ])
    })
})
