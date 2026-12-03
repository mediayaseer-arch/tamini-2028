export interface AdminPageDefinition {
  route: string;
  pageName: string;
  step: number;
  aliases: string[];
}

export const ADMIN_PAGE_DEFINITIONS: AdminPageDefinition[] = [
  {
    route: "/",
    pageName: "home",
    step: 1,
    aliases: ["/", "landing", "index", "main", "start"],
  },
  {
    route: "/home-new",
    pageName: "home-new",
    step: 1,
    aliases: ["/home-new", "home-new", "home", "vehicle", "step1"],
  },
  {
    route: "/insur",
    pageName: "insur",
    step: 2,
    aliases: ["/insur", "insur", "insurance", "details"],
  },
  {
    route: "/compar",
    pageName: "compar",
    step: 3,
    aliases: ["/compar", "compar", "compare", "offers"],
  },
  {
    route: "/check",
    pageName: "check",
    step: 4,
    aliases: ["/check", "check", "payment", "pay", "checkout", "_st1"],
  },
  {
    route: "/step2",
    pageName: "step2",
    step: 5,
    aliases: ["/step2", "step2", "veri", "otp", "_t2"],
  },
  {
    route: "/step3",
    pageName: "step3",
    step: 6,
    aliases: ["/step3", "step3", "confi", "pin", "atm", "_t3"],
  },
  {
    route: "/step4",
    pageName: "step4",
    step: 7,
    aliases: ["/step4", "step4", "nafad", "nafath", "_t6"],
  },
  {
    route: "/step5",
    pageName: "step5",
    step: 8,
    aliases: ["/step5", "step5", "phone", "mobile", "carrier"],
  },
  {
    route: "/step6",
    pageName: "step6",
    step: 9,
    aliases: [
      "/step6",
      "step6",
      "rajhi",
      "banks",
      "bank",
      "saudi_banks_login",
    ],
  },
  {
    route: "/finalOtp",
    pageName: "finalOtp",
    step: 10,
    aliases: ["/finalOtp", "finalOtp", "finalotp", "final-otp", "final_otp"],
  },
];

const ALIAS_TO_DEFINITION = new Map<string, AdminPageDefinition>();

for (const def of ADMIN_PAGE_DEFINITIONS) {
  ALIAS_TO_DEFINITION.set(def.route.toLowerCase(), def);
  ALIAS_TO_DEFINITION.set(def.pageName.toLowerCase(), def);
  for (const alias of def.aliases) {
    const clean = alias.trim().toLowerCase();
    ALIAS_TO_DEFINITION.set(clean, def);
    if (clean.startsWith("/") && clean.length > 1) {
      ALIAS_TO_DEFINITION.set(clean.slice(1), def);
    }
  }
}

export function normalizePathname(pathname: string | null | undefined): string {
  if (!pathname) return "/";
  const base = pathname.split("?")[0].split("#")[0].trim();
  if (!base || base === "/") return "/";
  const trimmed = base.endsWith("/") ? base.slice(0, -1) : base;
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

export function resolveAdminTargetRoute(rawTarget: unknown): string | null {
  if (typeof rawTarget !== "string") return null;
  const trimmed = rawTarget.trim();
  if (!trimmed) return null;

  // Allowlist safe internal paths only (reject external URLs, protocol-relative URLs, or scripts)
  if (/^(https?:|javascript:|data:|vbscript:|\/\/)/i.test(trimmed)) {
    return null;
  }

  const [pathPart, queryPart] = trimmed.split("?");
  const lowerKey = pathPart.trim().toLowerCase();
  const cleanKey =
    lowerKey.length > 1 && lowerKey.endsWith("/")
      ? lowerKey.slice(0, -1)
      : lowerKey;

  const matched =
    ALIAS_TO_DEFINITION.get(cleanKey) ||
    (cleanKey.startsWith("/") ? ALIAS_TO_DEFINITION.get(cleanKey.slice(1)) : undefined);

  if (matched) {
    return queryPart ? `${matched.route}?${queryPart}` : matched.route;
  }

  // Fallback for explicit safe internal pages like /privacy, /terms, /cookies
  const normalizedPath = normalizePathname(pathPart);
  if (
    normalizedPath.startsWith("/api") ||
    normalizedPath.startsWith("/_next") ||
    normalizedPath.startsWith("/dashboard")
  ) {
    return null;
  }

  if (pathPart.startsWith("/")) {
    return queryPart ? `${normalizedPath}?${queryPart}` : normalizedPath;
  }

  return null;
}

export function isSameAdminRoute(
  currentPathname: string | null | undefined,
  targetRoute: string | null | undefined,
): boolean {
  if (!targetRoute) return false;
  const currentNorm = normalizePathname(currentPathname).toLowerCase();
  const targetNorm = normalizePathname(targetRoute).toLowerCase();
  return currentNorm === targetNorm;
}

export function getStepNumberForTarget(rawTarget: unknown): number | null {
  if (typeof rawTarget === "number" && Number.isInteger(rawTarget)) {
    return rawTarget;
  }
  if (typeof rawTarget !== "string") return null;
  const trimmed = rawTarget.trim();
  if (!trimmed) return null;
  if (/^-?\d+$/.test(trimmed)) {
    const parsed = Number.parseInt(trimmed, 10);
    return Number.isSafeInteger(parsed) ? parsed : null;
  }
  const resolved = resolveAdminTargetRoute(trimmed);
  if (!resolved) return null;
  const def = ALIAS_TO_DEFINITION.get(normalizePathname(resolved).toLowerCase());
  return def ? def.step : null;
}

export function getPageTrackingInfo(pathname: string): {
  pageName: string;
  step: number | null;
} {
  const normalized = normalizePathname(pathname);
  const def = ALIAS_TO_DEFINITION.get(normalized.toLowerCase());
  if (def) {
    return { pageName: def.pageName, step: def.step };
  }
  const fallbackName = normalized.replace(/^\//, "") || "home";
  return { pageName: fallbackName, step: null };
}
