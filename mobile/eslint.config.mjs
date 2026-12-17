import { defineConfig, globalIgnores } from "eslint/config";
import ts from "eslint-config-next/typescript";
export default defineConfig([
  ...ts,
  globalIgnores([
    "mobile/generated/**",
    "mobile/android/**",
    "mobile/build/**",
    "mobile/node_modules/**",
  ]),
]);
