/** Where the users leave complaints, ideas and comments: a new issue in the app's public GitHub repository. */
export const FEEDBACK_URL = 'https://github.com/ghostjaleo352/zenfut/issues/new';

/** True for the feedback address (the only page the desktop window opens in the system browser). */
export const isFeedbackUrl = (url: string): boolean => url === FEEDBACK_URL || url.startsWith(`${FEEDBACK_URL}?`);
