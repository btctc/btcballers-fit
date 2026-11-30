import { NextResponse, type NextRequest } from "next/server";
import { routeFor } from "@/lib/domains";

// Runs before a page is drawn. It sends each address to the right place: btcballers.training
// opens the app, btcballers.fit stays the business website, and www goes to the plain address.
// The rules live in src/lib/domains.ts, where they are tested.
export function proxy(request: NextRequest) {
  const { to, gone } = routeFor(request.headers.get("host"), request.nextUrl.pathname);
  if (gone) return new NextResponse(null, { status: 404 });
  if (!to) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.hostname = to.host;
  url.pathname = to.path;
  return NextResponse.redirect(url, 308);
}

// Skip files the framework serves itself, and images.
export const config = { matcher: ["/((?!_next/|images/|videos/|.*\\.(?:png|jpg|jpeg|svg|ico|webp|mp4|woff2)$).*)"] };
