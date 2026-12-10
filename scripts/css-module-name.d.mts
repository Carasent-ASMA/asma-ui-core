export declare const MODULE_CLASS_PREFIX: string

/** Returns Vite's `css.modules.generateScopedName`; `root` is the package directory the path hash is relative to. */
export declare function createScopedNameGenerator(
    root: string,
): (local: string, filename: string, css?: string) => string
