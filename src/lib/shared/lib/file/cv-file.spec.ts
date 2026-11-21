import { describe, expect, it } from 'vitest';
import { MAX_CV_FILE_SIZE, validateCvFile } from './cv-file';

const PDF = 'application/pdf';
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

describe('validateCvFile', () => {
	it('should accept a PDF and a DOCX with matching signatures', async () => {
		expect(await validateCvFile(new File(['%PDF-1.7'], 'cv.PDF', { type: PDF }))).toBe('PDF');
		expect(await validateCvFile(new File(['PK\x03\x04rest'], 'cv.docx', { type: DOCX }))).toBe(
			'DOCX'
		);
		expect(await validateCvFile(new File(['PK\x03\x04rest'], 'cv.docx'))).toBe('DOCX');
	});

	it.each([
		['an unsupported extension', new File(['hello'], 'cv.txt', { type: 'text/plain' })],
		['a mismatching MIME type', new File(['%PDF-1.7'], 'cv.pdf', { type: 'image/png' })],
		['a renamed file', new File(['not a pdf'], 'cv.pdf', { type: PDF })]
	])('should reject %s', async (_, file) => {
		await expect(validateCvFile(file)).rejects.toMatchObject({ code: 'UNSUPPORTED_FILE_TYPE' });
	});

	it('should reject empty and oversized files', async () => {
		await expect(validateCvFile(new File([], 'cv.pdf', { type: PDF }))).rejects.toMatchObject({
			code: 'FILE_PARSE_ERROR'
		});
		const big = new File([new Uint8Array(MAX_CV_FILE_SIZE + 1)], 'cv.pdf', { type: PDF });
		await expect(validateCvFile(big)).rejects.toMatchObject({ code: 'FILE_TOO_LARGE' });
	});
});
