"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Sidebar,
  SidebarHeader,
  SidebarFooter,
  SidebarContent,
  SidebarRail,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  MessageSquareText,
  Send,
  FileText,
  Webhook,
  BarChart3,
  CreditCard,
  Settings,
  ExternalLink,
  Users,
  ShieldCheck,
  KeyRound,
  BookOpen,
  Workflow,
} from "lucide-react";
import { cn } from "@/lib/utils";

type NavItem = {
  label: string;
  href: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  badge?: string | React.ReactNode;
  external?: boolean;
  require?: string[]; // permission keys required to show
};

const mainNav: NavItem[] = [
  { label: "Overview", href: "/dashboard", icon: MessageSquareText },
  // { label: "Messaging", href: "/dashboard/messaging", icon: Send },
  // { label: "Workflows", href: "/dashboard/workflows", icon: Workflow },
  { label: "Integrations", href: "/dashboard/integrations", icon: Workflow },
  // { label: "Templates", href: "/dashboard/templates", icon: FileText },
  // { label: "Webhooks", href: "/dashboard/webhooks", icon: Webhook },
  // { label: "Analytics", href: "/dashboard/analytics", icon: BarChart3 },
  { label: "Billing", href: "/dashboard/billing", icon: CreditCard },
];

const settingsNav: NavItem[] = [
  // { label: "Project", href: "/dashboard/settings/project", icon: ShieldCheck },
  // { label: "API Keys", href: "/dashboard/api-keys", icon: KeyRound },
  { label: "Organization", href: "/dashboard/organizations", icon: Users },
  { label: "Docs", href: "https://your-docs.example.com", icon: BookOpen, external: true },
];

export function AppSidebar({ className }: { className?: string }) {
  const pathname = usePathname();

  return (
    <Sidebar
      side="left"
      variant="inset"
      collapsible="icon"
      className={className}
      style={
        {
          // You can tweak widths as documented in v3:
          // @see v3 docs
          // --sidebar-width: 288px;
          // --sidebar-width-mobile: 320px;
        } as React.CSSProperties
      }
    >
      <SidebarHeader className="px-3 py-2 bg-noise">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary">
            <MessageSquareText className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Link href="/dashboard" className="truncate text-sm font-semibold">
                WhatsApp.
              </Link>
              <Badge variant="outline" className="h-5 px-1.5 text-[11px]">
                Dev
              </Badge>
            </div>
            <p className="truncate text-xs text-muted-foreground">wa.example.com</p>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="bg-noise">
        <SidebarGroup>
          <SidebarGroupLabel>Main</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainNav.map((item) => {
                const active = isActive(pathname, item.href, item.href === "/dashboard");
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton asChild tooltip={item.label} isActive={active}>
                      <Link href={item.href} aria-current={active ? "page" : undefined}>
                        <item.icon className={cn("h-4.5 w-4.5", active ? "text-primary" : "text-muted-foreground")} />
                        <span className="truncate">{item.label}</span>
                        {item.badge ? (
                          <Badge variant="secondary" className="ml-auto h-5 px-1.5 text-[11px]">
                            {item.badge}
                          </Badge>
                        ) : null}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <Separator className="my-2" />

        <SidebarGroup>
          <SidebarGroupLabel>Settings</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {settingsNav.map((item) => {
                const isExternal = item.external || item.href.startsWith("http");
                const Comp = isExternal ? "a" : Link;
                const props = isExternal
                  ? { href: item.href, target: "_blank", rel: "noreferrer" }
                  : { href: item.href };
                const active = !isExternal && isActive(pathname, item.href);

                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton asChild tooltip={item.label} isActive={Boolean(active)}>
                      <Comp {...(props)} aria-current={active ? "page" : undefined}>
                        <item.icon className={cn("h-4.5 w-4.5", active ? "text-primary" : "text-muted-foreground")} />
                        <span className="truncate">{item.label}</span>
                        {isExternal ? (
                          <ExternalLink className="ml-auto h-3.5 w-3.5 text-muted-foreground" />
                        ) : null}
                      </Comp>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="gap-2 bg-noise">
        <Separator />
        <div className="flex items-center justify-between rounded-md border px-2 py-2">
          <div className="flex items-center gap-2">
            <span className="relative inline-flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
            </span>
            <span className="text-xs text-muted-foreground">API Status</span>
          </div>
          <Badge className="h-5 px-1.5 text-[11px]" variant="secondary">
            Operational
          </Badge>
        </div>

        <Link
          href="/dashboard/settings"
          className={cn(
            "flex items-center gap-2 rounded-md px-2 py-2 text-sm hover:bg-accent/40"
          )}
        >
          <Settings className="h-4.5 w-4.5 text-muted-foreground" />
          <span className="truncate">Settings</span>
        </Link>
      </SidebarFooter>

      {/* Rail for collapsed/icon mode */}
      <SidebarRail />
    </Sidebar>
  );
}

// Small helper
function isActive(pathname: string, href: string, end = false) {
  if (end) return pathname === href;
  return pathname === href || pathname.startsWith(href + "/");
}