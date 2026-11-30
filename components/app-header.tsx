"use client";

import {
  Check,
  ChevronsUpDown,
  CircleHelp,
  Images,
  Plus,
  Sparkles,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Project } from "@/lib/types";
import { useNewProjectDialog } from "@/components/new-project-dialog";
import { PatternCanvas } from "@/components/pattern-canvas";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { listProjects } from "@/lib/projects";
import { cn } from "@/lib/utils";
import { projectPath } from "@/lib/workspace-route";

type AppHeaderProps = {
  onHome?: () => void;
  projects?: Array<Pick<Project, "id" | "name" | "pattern">>;
  currentProjectId?: string;
  onSelectProject?: (id: string) => void;
  onNewProject?: () => void;
};

export function AppHeader({
  onHome,
  projects = [],
  currentProjectId,
  onSelectProject,
  onNewProject,
}: AppHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { openDialog } = useNewProjectDialog();
  const standalone = onNewProject === undefined;
  const [storedProjects, setStoredProjects] = useState<Project[]>([]);
  const isHelpPage = pathname === "/help";
  const isSkillPage = pathname === "/skill";
  const projectItems = standalone ? storedProjects : projects;
  const currentProject = projectItems.find(
    project => project.id === currentProjectId,
  );

  useEffect(() => {
    if (!standalone) return;
    let active = true;
    void listProjects()
      .then(items => active && setStoredProjects(items))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [standalone]);

  function selectProject(id: string) {
    if (onSelectProject) onSelectProject(id);
    else router.push(projectPath(id));
  }

  function newProject() {
    if (onNewProject) onNewProject();
    else openDialog();
  }

  const brand = (
    <>
      <span className="grid size-[34px] shrink-0 place-items-center overflow-hidden rounded-[9px] border border-border/80 bg-background shadow-[0_1px_2px_rgb(24_34_53/0.06)] transition-transform duration-200 group-hover:scale-[1.04]">
        <Image
          className="size-full object-cover"
          src="/logo.svg"
          alt=""
          width={34}
          height={34}
          priority
        />
      </span>
      <span className="flex items-center gap-2 max-[640px]:hidden">
        <span className="text-[0.94rem] font-[850] tracking-[-0.025em] text-foreground">
          拼豆图纸生成器
        </span>
        <span className="landing-mono rounded-md border border-border bg-background px-1.5 py-0.5 text-[0.62rem] font-bold tracking-[0.06em] text-muted-foreground max-[900px]:hidden">
          MARD 291
        </span>
      </span>
    </>
  );

  const navLinkClass = (active: boolean) =>
    cn(
      "inline-flex h-8 items-center gap-1.5 rounded-[8px] px-2.5 text-[0.76rem] font-bold transition-all max-[640px]:size-8 max-[640px]:justify-center max-[640px]:px-0",
      active
        ? "bg-card text-foreground shadow-[0_1px_2px_rgb(24_34_53/0.08),0_0_0_1px_color-mix(in_srgb,var(--border),transparent_25%)]"
        : "text-muted-foreground hover:text-foreground",
    );

  return (
    <header className="sticky top-0 z-50 flex h-[60px] items-center justify-between gap-3 border-b border-border/90 bg-card bg-card/92 px-4 text-foreground backdrop-blur-md sm:px-6 max-[640px]:h-14 max-[640px]:px-3">
      {onHome
        ? (
            <Button
              variant="ghost"
              className="group flex min-w-0 items-center gap-2.5 border-0 bg-transparent p-0 text-inherit hover:bg-transparent max-[640px]:min-h-11"
              onClick={onHome}
              aria-label="返回拼豆图纸生成器首页"
            >
              {brand}
            </Button>
          )
        : (
            <Link
              className="group inline-flex min-w-0 items-center gap-2.5 rounded-lg p-0 text-inherit no-underline max-[640px]:min-h-11"
              href="/"
            >
              {brand}
            </Link>
          )}

      <div className="flex items-center gap-2 sm:gap-3">
        <nav
          className="flex items-center gap-0.5 rounded-[11px] border border-border/80 bg-muted/70 p-0.5"
          aria-label="辅助导航"
        >
          <Link
            href="/skill"
            aria-current={isSkillPage ? "page" : undefined}
            aria-label="Skill 使用指南"
            className={navLinkClass(isSkillPage)}
          >
            <Sparkles size={14} />
            <span className="max-[640px]:sr-only">Skill</span>
          </Link>
          <Link
            href="/help"
            aria-current={isHelpPage ? "page" : undefined}
            aria-label="使用帮助"
            className={navLinkClass(isHelpPage)}
          >
            <CircleHelp size={14} />
            <span className="max-[640px]:sr-only">使用帮助</span>
          </Link>
          <span
            className="mx-0.5 h-4 w-px bg-border/80"
            aria-hidden="true"
          />
          <Link
            href="https://github.com/kuizuo/pin-dou"
            target="_blank"
            rel="noreferrer"
            aria-label="在 GitHub 查看项目"
            className={navLinkClass(false)}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-[14px] fill-current"
            >
              <path d="M12 .7a11.5 11.5 0 0 0-3.6 22.4c.6.1.8-.2.8-.6v-2.2c-3.3.7-4-1.4-4-1.4-.5-1.4-1.3-1.7-1.3-1.7-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.6-.3-5.4-1.3-5.4-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.4-2.7 5.4-5.4 5.7.4.4.8 1.1.8 2.2v3.2c0 .4.2.7.8.6A11.5 11.5 0 0 0 12 .7Z" />
            </svg>
            <span className="max-[768px]:sr-only">GitHub</span>
          </Link>
        </nav>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex h-10 w-[212px] cursor-pointer items-center gap-2 rounded-[11px] border border-border bg-background/85 py-1 pr-2.5 pl-1.5 text-foreground shadow-[0_1px_2px_rgb(24_34_53/0.03)] transition-all hover:border-foreground/25 hover:bg-card aria-expanded:border-primary aria-expanded:bg-accent/60 max-[640px]:relative max-[640px]:min-h-10! max-[640px]:w-[148px] max-[640px]:gap-[7px] max-[640px]:py-[3px] max-[640px]:pr-2 max-[640px]:pl-1 [&>svg]:w-3.5 [&>svg]:text-muted-foreground"
            >
              <span
                className={cn(
                  "grid size-7 shrink-0 place-items-center rounded-[7px] border text-foreground [&_svg]:size-[15px]",
                  currentProject
                    ? "overflow-hidden border-border bg-[#26344a] p-0.5 [&_canvas]:h-full [&_canvas]:w-full! [&_canvas]:object-contain"
                    : "border-primary/20 bg-accent/65 text-primary",
                )}
                aria-hidden="true"
              >
                {currentProject
                  ? (
                      <PatternCanvas
                        pattern={currentProject.pattern}
                        showGrid={false}
                      />
                    )
                  : (
                      <Images />
                    )}
              </span>
              <span className="grid min-w-0 flex-1 gap-px text-left leading-tight">
                <strong className="truncate text-[0.76rem] font-extrabold max-[640px]:max-w-[78px]">
                  {currentProject?.name || "我的图纸"}
                </strong>
                <small className="landing-mono truncate text-[0.62rem] text-muted-foreground">
                  {currentProject
                    ? `${currentProject.pattern.width}×${currentProject.pattern.height} · 共 ${projectItems.length} 个`
                    : `${projectItems.length} 个图纸`}
                </small>
              </span>
              <ChevronsUpDown />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="top-[calc(100%+1px)] mt-1.5 w-[min(304px,calc(100vw-24px))] rounded-xl border border-border p-1.5 shadow-[0_16px_42px_-12px_rgb(24_34_53/0.2)]">
            <DropdownMenuLabel className="flex items-center justify-between px-2 py-1.5">
              <span className="text-[0.72rem] font-bold text-muted-foreground">
                我的图纸
              </span>
              <span className="landing-mono rounded-full bg-muted px-2 py-0.5 text-[0.64rem] font-bold text-muted-foreground">
                {projectItems.length}
              </span>
            </DropdownMenuLabel>
            {projectItems.length
              ? (
                  <div className="grid gap-0.5">
                    {projectItems.map(project => (
                      <DropdownMenuItem
                        key={project.id}
                        className={cn(
                          "rounded-lg px-2 py-1.5",
                          project.id === currentProjectId
                            ? "bg-accent/80 font-bold text-foreground"
                            : "hover:bg-muted/80",
                        )}
                        onClick={() => selectProject(project.id)}
                      >
                        <span
                          className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-[8px] border border-border bg-[#26344a] p-0.5 text-muted-foreground [&_canvas]:h-full [&_canvas]:w-full! [&_canvas]:object-contain [&_svg]:w-[17px]"
                          aria-hidden="true"
                        >
                          <PatternCanvas
                            pattern={project.pattern}
                            showGrid={false}
                          />
                        </span>
                        <span className="grid min-w-0 flex-1 gap-0.5">
                          <span className="truncate text-[0.8rem] font-semibold">
                            {project.name}
                          </span>
                          <small className="landing-mono text-[0.65rem] text-muted-foreground">
                            {project.pattern.width}
                            ×
                            {project.pattern.height}
                            {" 格"}
                          </small>
                        </span>
                        {project.id === currentProjectId && (
                          <Check className="ml-auto text-primary" />
                        )}
                      </DropdownMenuItem>
                    ))}
                  </div>
                )
              : (
                  <DropdownMenuItem
                    disabled
                    className="rounded-lg text-[0.78rem]"
                  >
                    还没有保存的图纸
                  </DropdownMenuItem>
                )}
            <DropdownMenuSeparator className="my-1.5" />
            <DropdownMenuItem
              className="rounded-lg px-2 py-1.5 font-bold text-primary hover:bg-accent/75 hover:text-primary"
              onClick={newProject}
            >
              <span className="grid size-7 shrink-0 place-items-center rounded-[8px] border border-primary/25 bg-accent text-primary [&_svg]:size-[15px]">
                <Plus />
              </span>
              新建图纸
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
