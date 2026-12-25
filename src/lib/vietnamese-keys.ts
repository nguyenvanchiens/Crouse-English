/**
 * Whether a text has the marks of Vietnamese: a keyboard left in Vietnamese turns "too" into "tô" and "is" into "í", so
 * an English answer with one of them says something about the keyboard, not about the learner's English.
 */
export const hasVietnameseMarks = (text: string): boolean => /[đĐ\u0300-\u036f]/.test(text.normalize("NFD"));
