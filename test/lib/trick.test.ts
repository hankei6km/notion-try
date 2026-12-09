import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

import { trickApply, trickWipe } from '../../src/lib/trick.ts'

describe('trickApply', () => {
    it('should apply the trick to the content inside the span', () => {
        const input = '# Mock Markdown Content\n<span prop="value">text1</span>'
        const expected = '# Mock Markdown Content\n<span prop="value"></span>text1'
        assert.strictEqual(trickApply(input), expected)
    })
    it('should apply the trick to multiple spans', () => {
        const input = '# Mock Markdown Content\n<span prop="value1">text1</span>\n\ntext2\n\n<span prop="value3">text3</span>'
        const expected = '# Mock Markdown Content\n<span prop="value1"></span>text1\n\ntext2\n\n<span prop="value3"></span>text3'
        assert.strictEqual(trickApply(input), expected)
    })
    it('should not apply the trick when there is text after the span', () => {
        const input = '# Mock Markdown Content\n<span prop="value">text1</span>text2'
        const expected = '# Mock Markdown Content\n<span prop="value">text1</span>text2'
        assert.strictEqual(trickApply(input), expected)
    })
    it('should not apply the trick when there is text before the span', () => {
        const input = '# Mock Markdown Content\ntext1<span prop="value">text2</span>'
        const expected = '# Mock Markdown Content\ntext1<span prop="value">text2</span>'
        assert.strictEqual(trickApply(input), expected)
    })
    it('should apply the trick to the content inside list items', () => {
        const input = '# Mock Markdown Content\n- <span prop="value">text1</span>'
        const expected = '# Mock Markdown Content\n- <span prop="value"></span>text1'
        assert.strictEqual(trickApply(input), expected)
    })
    it('should apply the trick to multiple list items', () => {
        const input = '# Mock Markdown Content\n- <span prop="value1">text1</span>\n- text2\n- <span prop="value3">text3</span>'
        const expected = '# Mock Markdown Content\n- <span prop="value1"></span>text1\n- text2\n- <span prop="value3"></span>text3'
        assert.strictEqual(trickApply(input), expected)
    })
    it('should apply the trick to the content inside paragraphs', () => {
        const input = '# Mock Markdown Content\ntext1\n\n<p>\ntext2\n</p>'
        const expected = '# Mock Markdown Content\ntext1\n\n<p>\n\ntext2\n\n</p>'
        assert.strictEqual(trickApply(input), expected)
    })
    it('should apply the trick to multiple paragraphs', () => {
        const input = '# Mock Markdown Content\ntext1\n\n<p>\ntext2\n</p>\n\ntext3\n\n<p>\ntext4\n</p>'
        const expected = '# Mock Markdown Content\ntext1\n\n<p>\n\ntext2\n\n</p>\n\ntext3\n\n<p>\n\ntext4\n\n</p>'
        assert.strictEqual(trickApply(input), expected)
    })
    it('should apply the trick to the content inside callouts', () => {
        const input = '# Mock Markdown Content\ntext1\n\n<callout prop="value">\ntext2\n</callout>'
        const expected = '# Mock Markdown Content\ntext1\n\n<callout prop="value">\n\ntext2\n\n</callout>'
        assert.strictEqual(trickApply(input), expected)
    })
    it('should apply the trick to the content inside toggles', () => {
        const input = '# Mock Markdown Content\ntext1\n\n<toggle>\ntitle\n\ntext2\n</toggle>'
        const expected = '# Mock Markdown Content\ntext1\n\n<toggle>\ntitle\n\ntext2\n\n</toggle>'
        assert.strictEqual(trickApply(input), expected)
    })
    it('should apply the trick to the content inside nested spans', () => {
        const input = '# Mock Markdown Content\ntext1\n\n<toggle>\ntitle\n\n<span prop="value">text2</span>\n</toggle>'
        const expected = '# Mock Markdown Content\ntext1\n\n<toggle>\ntitle\n\n<span prop="value"></span>text2\n\n</toggle>'
        assert.strictEqual(trickApply(input), expected)
    })
})
describe('trickWipe', () => {
    it('should wipe the content inside the span', () => {
        const input = '# Mock Markdown Content\n<span prop="value"></span>text'
        const expected = '# Mock Markdown Content\n<span prop="value">text</span>'
        assert.strictEqual(trickWipe(input), expected)
    })
    it('should wipe multiple spans', () => {
        const input = '# Mock Markdown Content\n<span prop="value1"></span>text1\n\ntext2\n\n<span prop="value3"></span>text3'
        const expected = '# Mock Markdown Content\n<span prop="value1">text1</span>\n\ntext2\n\n<span prop="value3">text3</span>'
        assert.strictEqual(trickWipe(input), expected)
    })
    it('should not wipe the span when there is text after the span', () => {
        const input = '# Mock Markdown Content\n<span prop="value">text1</span>text2'
        const expected = '# Mock Markdown Content\n<span prop="value">text1</span>text2'
        assert.strictEqual(trickWipe(input), expected)
    })
    it('should not wipe the span when there is text before the span', () => {
        const input = '# Mock Markdown Content\ntext1<span prop="value">text2</span>'
        const expected = '# Mock Markdown Content\ntext1<span prop="value">text2</span>'
        assert.strictEqual(trickWipe(input), expected)
    })
    it('should wipe the content inside list items', () => {
        const input = '# Mock Markdown Content\n\n* <span prop="value"></span>text1'
        const expected = '# Mock Markdown Content\n\n* <span prop="value">text1</span>'
        assert.strictEqual(trickWipe(input), expected)
    })
    it('should wipe the content inside nested list items', () => {
        const input = '# Mock Markdown Content\n\n* <span prop="value"></span>text1'
        const expected = '# Mock Markdown Content\n\n* <span prop="value">text1</span>'
        assert.strictEqual(trickWipe(input), expected)
    })
    it('should wipe multiple list items', () => {
        const input = '# Mock Markdown Content\n\n- <span prop="value"></span>text1\n- text2\n- <span prop="value3"></span>text3'
        const expected = '# Mock Markdown Content\n\n- <span prop="value">text1</span>\n- text2\n- <span prop="value3">text3</span>'
        assert.strictEqual(trickWipe(input), expected)
    })
})
