import { describe, expect, it } from 'vitest';
import { extractCvText } from './extract-text';
import { parseCvText } from './parse-cv';
import docxUrl from './fixtures/sample.docx?url';
import pdfUrl from './fixtures/sample.pdf?url';

const load = async (url: string) => (await fetch(url)).blob();

describe('extractCvText', () => {
	it.each([
		['PDF', pdfUrl],
		['DOCX', docxUrl]
	] as const)('should read the text of a %s CV', async (type, url) => {
		const text = await extractCvText(await load(url), type);
		const lines = text
			.split('\n')
			.map((line) => line.trim())
			.filter(Boolean);

		expect(lines).toEqual([
			'Jane Doe',
			'Frontend Developer',
			'jane.doe@example.com',
			'Skills',
			'TypeScript, Svelte'
		]);
		expect(parseCvText(text)).toMatchObject({
			fullName: 'Jane Doe',
			email: 'jane.doe@example.com',
			skills: [
				{ name: 'TypeScript', normalizedName: 'typescript' },
				{ name: 'Svelte', normalizedName: 'svelte' }
			]
		});
	});

	it('should report a damaged file as a parse error', async () => {
		const damaged = new Blob(['%PDF-1.4 this is not really a pdf']);
		await expect(extractCvText(damaged, 'PDF')).rejects.toMatchObject({ code: 'FILE_PARSE_ERROR' });
		await expect(extractCvText(new Blob(['PK\x03\x04broken']), 'DOCX')).rejects.toMatchObject({
			code: 'FILE_PARSE_ERROR'
		});
	});
});
