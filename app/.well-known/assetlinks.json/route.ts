// Tells Android that the Hapi app belongs to this website, which removes the address bar in the app.
// ANDROID_CERT_SHA256 holds the fingerprint(s) from Play Console (Test and release > App integrity), separated by commas.
export function GET() {
  const prints = (process.env.ANDROID_CERT_SHA256 ?? "").split(",").map((p) => p.trim().toUpperCase()).filter((p) => /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(p));
  if (prints.length === 0) return Response.json([]);
  return Response.json([
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: { namespace: "android_app", package_name: "io.github.devvzz.hapi", sha256_cert_fingerprints: prints },
    },
  ]);
}
