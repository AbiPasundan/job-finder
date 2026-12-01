import { AppError } from '../errors';

/** CVs larger than this are rejected before being read (ERROR_HANDLING.md §7, Decision Log D13). */
export const MAX_CV_FILE_SIZE = 10 * 1024 * 1024;

export type CvFileType = 'PDF' | 'DOCX';

const FORMATS: Record<CvFileType, { extension: string; mimeTypes: string[]; magic: number[] }> = {
	PDF: { extension: '.pdf', mimeTypes: ['application/pdf'], magic: [0x25, 0x50, 0x44, 0x46] }, // %PDF
	DOCX: {
		extension: '.docx',
		mimeTypes: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
		magic: [0x50, 0x4b, 0x03, 0x04] // PK.. (ZIP container)
	}
};

/** Accept list for `<input type="file">`. */
export const CV_FILE_ACCEPT = Object.values(FORMATS)
	.flatMap((format) => [format.extension, ...format.mimeTypes])
	.join(',');

/**
 * Checks extension, MIME type, size and the file signature. The browser derives the MIME type
 * from the name, so the signature is what proves the content is really a PDF or DOCX.
 */
export async function validateCvFile(file: File): Promise<CvFileType> {
	const name = file.name.toLowerCase();
	const type = (Object.keys(FORMATS) as CvFileType[]).find((key) =>
		name.endsWith(FORMATS[key].extension)
	);
	if (!type) {
		throw new AppError('UNSUPPORTED_FILE_TYPE', `Unsupported extension: ${file.name}`, {
			userMessage: 'Please upload a PDF or DOCX file.'
		});
	}

	const format = FORMATS[type];
	// Some systems report an empty type for DOCX; a wrong non-empty type is rejected.
	if (file.type !== '' && !format.mimeTypes.includes(file.type)) {
		throw new AppError('UNSUPPORTED_FILE_TYPE', `MIME type ${file.type} does not match ${type}`, {
			userMessage: `This file does not look like a valid ${type} document.`
		});
	}
	if (file.size === 0) {
		throw new AppError('FILE_PARSE_ERROR', 'Empty file', { userMessage: 'This file is empty.' });
	}
	if (file.size > MAX_CV_FILE_SIZE) {
		throw new AppError('FILE_TOO_LARGE', `File is ${file.size} bytes`, {
			userMessage: 'This file exceeds the maximum size of 10 MB.'
		});
	}

	const header = new Uint8Array(await file.slice(0, format.magic.length).arrayBuffer());
	if (!format.magic.every((byte, index) => header[index] === byte)) {
		throw new AppError('UNSUPPORTED_FILE_TYPE', `Signature does not match ${type}`, {
			userMessage: `This file does not look like a valid ${type} document.`
		});
	}
	return type;
}
