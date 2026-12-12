import { Navigate, useLocation } from "react-router";

import { OnboardingPage } from "./OnboardingPage";
import { useOrganization } from "./useOrganization";

/**
 * Sends a business that hasn't picked its type yet to the setup page.
 * If the business can't be loaded (e.g. an older database without
 * organizations), the app keeps working as a general CRM.
 */
export const OnboardingGuard = () => {
  const { data: organization } = useOrganization();
  const location = useLocation();
  if (
    organization &&
    !organization.onboarding_completed &&
    location.pathname !== OnboardingPage.path
  ) {
    return <Navigate to={OnboardingPage.path} replace />;
  }
  return null;
};
