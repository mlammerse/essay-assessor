import { clerkMiddleware } from "@clerk/nextjs/server";

// clerkMiddleware runs on every matched request to populate the auth() context.
// We deliberately do NOT call auth.protect() here: its signed-out default is a
// bare 404, which is a poor UX. Enforcement lives in explicit server checks that
// redirect to /sign-in (app/app/layout.tsx) or return 401 (the API routes) —
// predictable and the same in keyless dev and with real keys.
export default clerkMiddleware();

export const config = {
  matcher: [
    // Skip Next internals and static files, unless found in search params.
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes.
    "/(api|trpc)(.*)",
  ],
};
