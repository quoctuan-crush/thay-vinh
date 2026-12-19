import js from "@eslint/js";
import ts from "typescript-eslint";
import hooks from "eslint-plugin-react-hooks";
export default ts.config(
  { ignores: ["**/dist/**", "**/node_modules/**"] },
  js.configs.recommended,
  ...ts.configs.recommended,
  {
    files: ["src/frontend/src/**/*.{ts,tsx}"],
    plugins: { "react-hooks": hooks },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "error",
    },
  },
  {
    files: ["src/frontend/src/**/*.tsx"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "**/services/**",
                "**/*.api",
                "**/backend/**",
                "**/engine/**",
              ],
              message: "Gọi API qua hook để quản lý trạng thái và lỗi.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/backend/src/modules/**/*.controller.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/*.repository", "**/infrastructure/**", "mongoose"],
              message: "Controller gọi service để xử lý dữ liệu.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/engine/src/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            "**/backend/**",
            "**/frontend/**",
            "@nestjs/*",
            "react",
            "mongoose",
          ],
        },
      ],
    },
  },
  {
    files: ["src/frontend/src/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: ["**/backend/**", "**/engine/**"] },
      ],
    },
  },
  {
    files: ["src/shared/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            "**/backend/**",
            "**/frontend/**",
            "**/engine/**",
            "@nestjs/*",
            "react",
            "mongoose",
            "node:*",
            "@tensorflow/*",
          ],
        },
      ],
    },
  },
  {
    files: ["src/backend/src/modules/**/*.service.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: ["**/frontend/**", "**/engine/src/**"] },
      ],
    },
  },
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_" },
      ],
    },
  },
);
