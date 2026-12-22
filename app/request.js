export async function request(path, options) {
  if (process.env.NEXT_PUBLIC_PAGES) {
    const { demoRequest } = await import("./static-demo");
    return demoRequest(path, options);
  }
  return fetch(path, options);
}
