import { AppError } from '#shared/lib/errors';
import type { CvFileType } from '#shared/lib/file';

async function extractPdfText(data: ArrayBuffer): Promise<string> {
	// Loaded on demand: PDF.js is large and only needed when a CV is uploaded.
	const [pdfjs, { default: workerUrl }] = await Promise.all([
		import('pdfjs-dist'),
		import('pdfjs-dist/build/pdf.worker.min.mjs?url')
	]);
	pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

	const task = pdfjs.getDocument({ data });
	try {
		const document = await task.promise;
		const pages: string[] = [];
		for (let number = 1; number <= document.numPages; number += 1) {
			const content = await (await document.getPage(number)).getTextContent();
			let text = '';
			for (const item of content.items) {
				if ('str' in item) text += item.str + (item.hasEOL ? '\n' : '');
			}
			pages.push(text);
		}
		return pages.join('\n');
	} finally {
		await task.destroy();
	}
}

async function extractDocxText(data: ArrayBuffer): Promise<string> {
	const { default: mammoth } = await import('mammoth');
	const result = await mammoth.extractRawText({ arrayBuffer: data });
	return result.value;
}

/**
 * Reads the plain text of a validated CV. Throws `FILE_PARSE_ERROR` when the document cannot be
 * read; an image-only PDF yields an empty string because OCR is out of scope.
 */
export async function extractCvText(file: Blob, type: CvFileType): Promise<string> {
	try {
		const data = await file.arrayBuffer();
		const text = type === 'PDF' ? await extractPdfText(data) : await extractDocxText(data);
		return text
			.replace(/\r\n?/g, '\n')
			.replace(/[ \t\u00a0]+/g, ' ')
			.replace(/\n{3,}/g, '\n\n')
			.trim();
	} catch (error) {
		const isPassword = error instanceof Error && error.name === 'PasswordException';
		throw new AppError('FILE_PARSE_ERROR', `Could not read ${type}: ${String(error)}`, {
			cause: error,
			userMessage: isPassword
				? 'This PDF is password protected. Remove the password and upload it again.'
				: "We couldn't read this CV. The file may be damaged; please try another file."
		});
	}
}
