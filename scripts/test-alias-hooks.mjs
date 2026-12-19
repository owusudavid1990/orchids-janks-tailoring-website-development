// Lets `node --test` resolve the `@/` paths in tsconfig. Next does this itself.
export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("@/")) {
    return {
      shortCircuit: true,
      url: new URL(`../src/${specifier.slice(2)}.ts`, import.meta.url).href,
    };
  }
  return nextResolve(specifier, context);
}
