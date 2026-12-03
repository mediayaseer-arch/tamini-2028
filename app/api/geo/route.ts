import { NextRequest, NextResponse } from "next/server";
import { convertToAlpha3, countryCodeMap, countryNameMap } from "@/lib/country-codes";
import {
  csrfErrorResponse,
  verifyCsrfRequest,
  withCsrfResponse,
} from "@/lib/csrf-server";

const ALPHA2_TO_NAME: Record<string, string> = {
  SA: "Saudi Arabia",
  AE: "United Arab Emirates",
  KW: "Kuwait",
  QA: "Qatar",
  BH: "Bahrain",
  OM: "Oman",
  JO: "Jordan",
  EG: "Egypt",
  LB: "Lebanon",
  IQ: "Iraq",
  YE: "Yemen",
  SY: "Syria",
  PS: "Palestine",
  MA: "Morocco",
  DZ: "Algeria",
  TN: "Tunisia",
  LY: "Libya",
  SD: "Sudan",
  US: "United States",
  GB: "United Kingdom",
};

const ALPHA3_TO_NAME: Record<string, string> = Object.entries(countryNameMap).reduce(
  (acc, [name, code]) => {
    acc[code] = name;
    return acc;
  },
  { USA: "United States", GBR: "United Kingdom" } as Record<string, string>
);

export async function GET(request: NextRequest) {
  const csrf = verifyCsrfRequest(request);
  if (!csrf.valid) {
    return csrfErrorResponse(request);
  }

  const rawHeader =
    request.headers.get("x-vercel-ip-country") ||
    request.headers.get("cf-ipcountry") ||
    request.headers.get("x-appengine-country") ||
    request.headers.get("x-country-code") ||
    "";

  const cleaned = rawHeader.trim().toUpperCase();

  // Ignore unknown/tor/private placeholders such as ZZ or XX
  if (/^[A-Z]{2}$/.test(cleaned) && cleaned !== "ZZ" && cleaned !== "XX") {
    const countryCode = countryCodeMap[cleaned] || convertToAlpha3(cleaned);
    const countryName = ALPHA2_TO_NAME[cleaned] || ALPHA3_TO_NAME[countryCode] || countryCode;
    return withCsrfResponse(
      request,
      NextResponse.json(
        { countryCode, countryName },
        { headers: { "Cache-Control": "private, max-age=3600" } }
      ),
      csrf.token,
    );
  }

  if (/^[A-Z]{3}$/.test(cleaned) && ALPHA3_TO_NAME[cleaned]) {
    return withCsrfResponse(
      request,
      NextResponse.json(
        { countryCode: cleaned, countryName: ALPHA3_TO_NAME[cleaned] },
        { headers: { "Cache-Control": "private, max-age=3600" } }
      ),
      csrf.token,
    );
  }

  return withCsrfResponse(
    request,
    NextResponse.json(
      { countryCode: "SAU", countryName: "Saudi Arabia" },
      { headers: { "Cache-Control": "private, max-age=3600" } }
    ),
    csrf.token,
  );
}
