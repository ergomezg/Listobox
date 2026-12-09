import { FlatCompat } from "@eslint/eslintrc";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  {
    ignores: [
      ".next/**",
      "out/**",
      "build/**",
      "node_modules/**",
      "next-env.d.ts",
      "public/sw.js",
    ],
  },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/ban-ts-comment": [
        "error",
        {
          "ts-expect-error": true,
          "ts-ignore": true,
          "ts-nocheck": true,
        },
      ],
      "@next/next/no-img-element": "error",
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "lucide-react",
              message:
                "Regla #11: Usa exclusivamente @phosphor-icons/react para iconografía.",
            },
            {
              name: "react-icons",
              message:
                "Regla #11: Usa exclusivamente @phosphor-icons/react para iconografía.",
            },
            {
              name: "@mui/icons-material",
              message:
                "Regla #11: Usa exclusivamente @phosphor-icons/react para iconografía.",
            },
          ],
          patterns: [
            {
              group: ["@heroicons/*", "react-icons/*"],
              message:
                "Regla #11: Usa exclusivamente @phosphor-icons/react para iconografía.",
            },
          ],
        },
      ],
    },
  },
];

export default eslintConfig;
