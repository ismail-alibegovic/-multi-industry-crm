import {
  Blocks,
  FileText,
  Import,
  Plus,
  Settings,
  User,
  Users,
} from "lucide-react";
import { CanAccess, useTranslate, useUserMenu } from "ra-core";
import { Link } from "react-router";
import { ThemeModeToggle } from "@/components/admin/theme-mode-toggle";
import { UserMenu } from "@/components/admin/user-menu";
import { buttonVariants } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

import { useConfigurationContext } from "../root/ConfigurationContext";
import { ImportPage } from "../misc/ImportPage";
import { ChangelogPage } from "../misc/ChangelogPage";
import { GlobalSearchButton } from "../search/GlobalSearchButton";
import { OnboardingPage } from "../packs/OnboardingPage";
import {
  useBusinessTerms,
  useBusinessType,
  useOrganization,
} from "../packs/useOrganization";
import {
  useCurrentNavPath,
  useNavItems,
  type NavItem,
} from "../packs/useNavItems";

const Header = () => {
  const { title } = useConfigurationContext();
  const { data: organization } = useOrganization();
  const translate = useTranslate();
  const businessType = useBusinessType();
  const BrandIcon = businessType.icon;
  const terms = useBusinessTerms();
  const items = useNavItems();
  const currentPath = useCurrentNavPath(items);
  const canBook = businessType.nav.some((item) => item.to === "/reservations");
  const primaryAction = canBook
    ? {
        to: "/reservations/create",
        label: translate("crm.reservations.new", { _: "New reservation" }),
      }
    : {
        to: "/contacts/create",
        label: translate("crm.header.new_contact", {
          _: `New ${terms.contact.toLowerCase()}`,
          name: terms.contact.toLowerCase(),
        }),
      };

  return (
    <aside className="sticky top-0 flex h-screen w-16 shrink-0 flex-col border-r bg-secondary/60 lg:w-60">
      <Link
        to="/"
        className="flex items-center gap-3 px-3 pt-5 pb-4 text-secondary-foreground no-underline lg:px-5"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-background shadow-xs ring-1 ring-border">
          <BrandIcon className="size-5" aria-hidden />
        </span>
        <span className="hidden min-w-0 lg:block">
          <span className="block truncate text-base font-semibold leading-tight">
            {organization?.name || title}
          </span>
          <span className="block truncate text-xs text-muted-foreground">
            {translate(`crm.packs.${businessType.id}.label`, {
              _: businessType.label,
            })}
          </span>
        </span>
      </Link>

      <div className="flex flex-col gap-2 px-3 pb-4 lg:px-4">
        <Link
          to={primaryAction.to}
          aria-label={primaryAction.label}
          className={cn(
            buttonVariants({ size: "default" }),
            "w-full justify-center gap-2 px-0 lg:px-3",
          )}
        >
          <Plus className="size-4" />
          <span className="hidden lg:inline">{primaryAction.label}</span>
        </Link>
        <div className="hidden lg:block [&>button]:w-full">
          <GlobalSearchButton />
        </div>
        <div className="flex justify-center lg:hidden">
          <GlobalSearchButton variant="icon" />
        </div>
      </div>

      <nav
        aria-label={translate("crm.header.main_menu", { _: "Main menu" })}
        className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 lg:px-4"
      >
        {items.map((item) => (
          <NavigationItem
            key={item.to}
            item={item}
            isActive={currentPath === item.to}
          />
        ))}
      </nav>

      <div className="flex flex-col items-center gap-2 border-t px-3 py-3 lg:flex-row lg:justify-between lg:px-4">
        <ThemeModeToggle />
        <UserMenu>
          <ProfileMenu />
          <CanAccess resource="sales" action="list">
            <UsersMenu />
          </CanAccess>
          <CanAccess resource="configuration" action="edit">
            <SettingsMenu />
            <BusinessTypeMenu />
          </CanAccess>
          <ImportFromJsonMenuItem />
          <ChangelogMenuItem />
        </UserMenu>
      </div>
    </aside>
  );
};

const NavigationItem = ({
  item,
  isActive,
}: {
  item: NavItem;
  isActive: boolean;
}) => {
  const Icon = item.icon;
  return (
    <Link
      to={item.to}
      title={item.label}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "flex items-center justify-center gap-3 rounded-lg px-2 py-2 text-sm font-medium no-underline transition-colors lg:justify-start lg:px-3",
        isActive
          ? "bg-background text-foreground shadow-xs ring-1 ring-border"
          : "text-muted-foreground hover:bg-background/60 hover:text-foreground",
      )}
    >
      <Icon className="size-[18px] shrink-0" aria-hidden />
      <span className="hidden truncate lg:inline">{item.label}</span>
    </Link>
  );
};

const UsersMenu = () => {
  const translate = useTranslate();
  const userMenuContext = useUserMenu();
  if (!userMenuContext) {
    throw new Error("<UsersMenu> must be used inside <UserMenu?");
  }
  return (
    <DropdownMenuItem
      onClick={userMenuContext.onClose}
      render={<Link to="/sales" className="flex items-center gap-2" />}
    >
      <Users />
      {translate("resources.sales.name", { smart_count: 2 })}
    </DropdownMenuItem>
  );
};

const ProfileMenu = () => {
  const translate = useTranslate();
  const userMenuContext = useUserMenu();
  if (!userMenuContext) {
    throw new Error("<ProfileMenu> must be used inside <UserMenu?");
  }
  return (
    <DropdownMenuItem
      onClick={userMenuContext.onClose}
      render={<Link to="/profile" className="flex items-center gap-2" />}
    >
      <User />
      {translate("crm.profile.title")}
    </DropdownMenuItem>
  );
};

const SettingsMenu = () => {
  const translate = useTranslate();
  const userMenuContext = useUserMenu();
  if (!userMenuContext) {
    throw new Error("<SettingsMenu> must be used inside <UserMenu>");
  }
  return (
    <DropdownMenuItem
      onClick={userMenuContext.onClose}
      render={<Link to="/settings" className="flex items-center gap-2" />}
    >
      <Settings />
      {translate("crm.settings.title")}
    </DropdownMenuItem>
  );
};

const BusinessTypeMenu = () => {
  const translate = useTranslate();
  const userMenuContext = useUserMenu();
  if (!userMenuContext) {
    throw new Error("<BusinessTypeMenu> must be used inside <UserMenu>");
  }
  return (
    <DropdownMenuItem
      onClick={userMenuContext.onClose}
      render={
        <Link to={OnboardingPage.path} className="flex items-center gap-2" />
      }
    >
      <Blocks />
      {translate("crm.onboarding.menu", { _: "Business type" })}
    </DropdownMenuItem>
  );
};

const ImportFromJsonMenuItem = () => {
  const translate = useTranslate();
  const userMenuContext = useUserMenu();
  if (!userMenuContext) {
    throw new Error("<ImportFromJsonMenuItem> must be used inside <UserMenu>");
  }
  return (
    <DropdownMenuItem
      onClick={userMenuContext.onClose}
      render={<Link to={ImportPage.path} className="flex items-center gap-2" />}
    >
      <Import />
      {translate("crm.header.import_data")}
    </DropdownMenuItem>
  );
};

const ChangelogMenuItem = () => {
  const translate = useTranslate();
  const userMenuContext = useUserMenu();
  if (!userMenuContext) {
    throw new Error("<ChangelogMenuItem> must be used inside <UserMenu>");
  }
  return (
    <DropdownMenuItem
      onClick={userMenuContext.onClose}
      render={
        <Link to={ChangelogPage.path} className="flex items-center gap-2" />
      }
    >
      <FileText />
      {translate("crm.changelog.title")}
    </DropdownMenuItem>
  );
};
export default Header;
