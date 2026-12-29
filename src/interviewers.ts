import options from '../shared/interviewer-options.json';

export const { styles: interviewerStyles, roles: interviewerRoles } = options;
export type InterviewLanguage = 'English' | 'Hindi';
export type InterviewAvatar = 'maya' | 'aarav';
export type InterviewerDraft = {
  name: string; avatar: InterviewAvatar; style: string; language: InterviewLanguage; role: string;
};
export type ProfileCopy = { bio: string; introduction: string; source: 'sample' | 'sarvam' };
export type InterviewerProfile = InterviewerDraft & { bio: string; introduction: string; source: ProfileCopy['source'] | 'built-in' };

export const interviewerPortraits: Record<InterviewAvatar, string> = {
  maya: '/maya-editorial.webp',
  aarav: '/aarav-editorial.webp',
};

export function interviewerLocale(language: InterviewLanguage) {
  return language === 'Hindi' ? 'hi-IN' : 'en-IN';
}

export function builtInInterviewers(language: InterviewLanguage): InterviewerProfile[] {
  return [{
    name: 'Maya', avatar: 'maya', style: 'Supportive', language, role: 'Interview Coach', source: 'built-in',
    bio: 'Friendly and professional. Maya gives you room to think and invites you to explain your reasoning.',
    introduction: language === 'Hindi'
      ? 'नमस्ते, मैं माया हूँ, आपकी वर्चुअल इंटरव्यूअर। जवाब देने से पहले सोचने के लिए समय लें। आप बोलकर या लिखकर जवाब दे सकते हैं।'
      : 'Hi, I’m Maya, your virtual interviewer. Take a moment to think before you answer. You can speak or type your responses.',
  }, {
    name: 'Aarav', avatar: 'aarav', style: 'Structured', language, role: 'Interview Coach', source: 'built-in',
    bio: 'Calm and professional. Aarav asks focused questions and follows up on the details of your examples.',
    introduction: language === 'Hindi'
      ? 'नमस्ते, मैं आरव हूँ। मैं एक बार में एक सवाल पूछूँगा। अपने जवाब में बताइए कि आपने क्या किया और उसका क्या नतीजा निकला।'
      : 'Hello, I’m Aarav. I’ll ask one question at a time. When you share an example, tell me what you did and what happened next.',
  }];
}
