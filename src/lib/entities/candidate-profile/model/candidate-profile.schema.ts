import { z } from 'zod';
import {
	baseEntitySchema,
	employmentTypeSchema,
	geoLocationSchema,
	httpUrlSchema,
	idSchema,
	partialDateSchema,
	salaryRangeSchema,
	workModeSchema
} from '#shared/lib/validation';

export const SKILL_PROFICIENCIES = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT'] as const;
export const LANGUAGE_PROFICIENCIES = [
	'BASIC',
	'INTERMEDIATE',
	'ADVANCED',
	'FLUENT',
	'NATIVE'
] as const;

const requiredText = z.string().trim().min(1);
const years = z.number().nonnegative().finite();

export const educationSchema = z.object({
	id: idSchema,
	institution: requiredText,
	degree: z.string().optional(),
	fieldOfStudy: z.string().optional(),
	startDate: partialDateSchema.optional(),
	endDate: partialDateSchema.optional(),
	isCurrent: z.boolean()
});
export type Education = z.infer<typeof educationSchema>;

export const candidateSkillSchema = z.object({
	name: requiredText,
	normalizedName: requiredText,
	proficiency: z.enum(SKILL_PROFICIENCIES).optional(),
	yearsOfExperience: years.optional()
});
export type CandidateSkill = z.infer<typeof candidateSkillSchema>;

export const candidateLanguageSchema = z.object({
	name: requiredText,
	proficiency: z.enum(LANGUAGE_PROFICIENCIES).optional()
});
export type CandidateLanguage = z.infer<typeof candidateLanguageSchema>;

export const workExperienceSchema = z.object({
	id: idSchema,
	company: requiredText,
	position: requiredText,
	description: z.string().optional(),
	employmentType: employmentTypeSchema.optional(),
	startDate: partialDateSchema.optional(),
	endDate: partialDateSchema.optional(),
	isCurrent: z.boolean()
});
export type WorkExperience = z.infer<typeof workExperienceSchema>;

/** A personal or freelance project: evidence of experience, never formal employment. */
export const projectSchema = z.object({
	id: idSchema,
	name: requiredText,
	description: z.string().optional(),
	url: httpUrlSchema.optional(),
	skills: z.array(z.string())
});
export type Project = z.infer<typeof projectSchema>;

/** The candidate used for matching; the MVP keeps one (DATA_MODEL.md §4.3, §6.2). */
export const candidateProfileSchema = baseEntitySchema.extend({
	fullName: requiredText,
	email: z.email().optional(),
	phone: z.string().optional(),
	headline: z.string().optional(),
	summary: z.string().optional(),
	location: geoLocationSchema,
	yearsOfExperience: years.optional(),
	education: z.array(educationSchema),
	skills: z.array(candidateSkillSchema),
	languages: z.array(candidateLanguageSchema),
	workExperiences: z.array(workExperienceSchema),
	targetRoles: z.array(z.string()),
	targetCountries: z.array(z.string()),
	preferredWorkModes: z.array(workModeSchema),
	preferredEmploymentTypes: z.array(employmentTypeSchema),
	salaryExpectation: salaryRangeSchema.optional(),
	activeResumeId: idSchema.optional(),
	/** Portfolio and professional links, certifications and projects (PRD §6.3, Decision Log D14). */
	links: z.array(httpUrlSchema).optional(),
	certifications: z.array(requiredText).optional(),
	projects: z.array(projectSchema).optional()
});
export type CandidateProfile = z.infer<typeof candidateProfileSchema>;
