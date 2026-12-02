export const STUDENT_TOUR_EVENT = 'mtfq:start-student-tour';
export const STUDENT_PAGE_GUIDE_EVENT = 'mtfq:open-student-page-guide';

export const triggerStudentOnboardingTour = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(STUDENT_TOUR_EVENT));
  }
};

export const triggerStudentPageGuide = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(STUDENT_PAGE_GUIDE_EVENT));
  }
};
