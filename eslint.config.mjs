import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const next = require("eslint-config-next");

const eslintConfig = [
  ...next,
  {
    rules: {
      "react/no-unescaped-entities": "off",
      "@next/next/no-img-element": "off",
      "@typescript-eslint/no-unused-vars": "off",
      "@typescript-eslint/no-explicit-any": "off",
      "react-hooks/exhaustive-deps": "off",
      // These compiler rules shipped with eslint-config-next 16 and were not
      // part of the previous `extends: ['next']` setup.
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/immutability": "off",
      "react-hooks/purity": "off",
      "import/no-unresolved": "error",
      // Named export checks currently false-fail on supabase-js and cva types.
      "import/named": "off",
      "import/default": "error",
      "import/namespace": "error",
      "import/no-absolute-path": "error",
      "import/no-dynamic-require": "error",
      "import/no-self-import": "error",
      "import/no-cycle": "error",
      "import/no-useless-path-segments": "error",
    },
  },
];

export default eslintConfig;
