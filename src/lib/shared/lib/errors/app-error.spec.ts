import { describe, expect, it } from 'vitest';
import { AppError, getUserMessage, toAppError } from './app-error';

describe('AppError', () => {
	it('should carry a code, a technical message and the original cause', () => {
		const cause = new Error('disk failure');
		const error = new AppError('STORAGE_ERROR', 'put failed on jobs', { cause });

		expect(error).toBeInstanceOf(Error);
		expect(error.code).toBe('STORAGE_ERROR');
		expect(error.message).toBe('put failed on jobs');
		expect(error.cause).toBe(cause);
	});

	it('should fall back to the standard user message of its code', () => {
		const error = new AppError('STORAGE_QUOTA_EXCEEDED', 'QuotaExceededError');

		expect(error.userMessage).toBe(
			'Your browser storage is full. Free up some space and try again.'
		);
	});

	it('should prefer an explicit user message', () => {
		const error = new AppError('VALIDATION_ERROR', 'title missing', {
			userMessage: 'Enter a job title.'
		});

		expect(error.userMessage).toBe('Enter a job title.');
	});
});

describe('toAppError', () => {
	it('should return an AppError unchanged', () => {
		const error = new AppError('NOT_FOUND', 'job missing');

		expect(toAppError(error)).toBe(error);
	});

	it('should wrap an unknown error and keep it as the cause', () => {
		const cause = new TypeError('Cannot read properties of undefined');
		const error = toAppError(cause, 'MATCHING_ERROR');

		expect(error.code).toBe('MATCHING_ERROR');
		expect(error.cause).toBe(cause);
		expect(error.message).toBe('Cannot read properties of undefined');
	});

	it('should wrap a thrown non-error value', () => {
		const error = toAppError('boom');

		expect(error.code).toBe('UNKNOWN_ERROR');
		expect(error.message).toBe('boom');
	});
});

describe('getUserMessage', () => {
	it('should return the user message of an AppError', () => {
		expect(getUserMessage(new AppError('NETWORK_ERROR', 'Failed to fetch'))).toBe(
			'Unable to connect. Check your internet connection and try again.'
		);
	});

	it('should never expose the technical message of an unknown error', () => {
		expect(getUserMessage(new TypeError('Cannot read properties of undefined'))).toBe(
			'Something went wrong. Please try again.'
		);
	});
});
