/**
 * Access 访问控制页面 - 展示所有子菜单卡片
 */

import { Link } from "react-router-dom";
import {
  ChevronRight,
  Users,
  UserCog,
  UsersRound,
  Lock,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";

// 子菜单配置
const accessItems = [
  {
    title: "Users",
    url: "/users",
    description: "Manage user accounts and access control",
    icon: Users,
  },
  {
    title: "Roles",
    url: "/roles",
    description: "Configure user roles and permissions",
    icon: UserCog,
  },
  {
    title: "Team",
    url: "#",
    description: "Manage your team members and permissions",
    icon: UsersRound,
  },
  {
    title: "Access Control",
    url: "#",
    description: "Configure access control policies and rules",
    icon: Lock,
  },
];

export default function AccessPage() {
  return (
    <section className="flex flex-1 flex-col gap-6 px-4 py-5 md:px-7 md:py-6">
      <PageHeader
        title="Access"
        sub="Manage user access, roles, and permissions"
      />

      <div className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
        {accessItems.map((item) => (
          <Link
            key={item.title}
            to={item.url}
            className="group flex items-start gap-3.5 bg-background p-5 transition-colors hover:bg-hover"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-background text-fg-muted">
              <item.icon className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-semibold text-foreground">
                {item.title}
              </span>
              <span className="mt-1 block text-[12.5px] leading-relaxed text-fg-muted">
                {item.description}
              </span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-fg-subtle transition-colors group-hover:text-foreground" />
          </Link>
        ))}
      </div>
    </section>
  );
}
