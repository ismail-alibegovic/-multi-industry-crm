import { type ReactNode } from "react";
import { useIsMobile } from "@/hooks/use-mobile";

import { MobileBackButton } from "../misc/MobileBackButton";
import { MobileContent } from "./MobileContent";
import MobileHeader from "./MobileHeader";

/**
 * Wraps a page so it fits both layouts: on a phone it gets the fixed
 * mobile header (with the title and search) and padding that clears the
 * bottom navigation; on a larger screen the children render as they are.
 */
export const ResponsivePage = ({
  title,
  backTo,
  children,
}: {
  title: string;
  /** Shows a back arrow in the mobile header that goes to this path */
  backTo?: string;
  children: ReactNode;
}) => {
  const isMobile = useIsMobile();
  if (!isMobile) return <>{children}</>;
  return (
    <>
      <MobileHeader>
        {backTo ? <MobileBackButton to={backTo} /> : null}
        <h1 className="min-w-0 flex-1 truncate text-xl font-semibold">
          {title}
        </h1>
      </MobileHeader>
      <MobileContent>{children}</MobileContent>
    </>
  );
};
